import { NView, NText } from 'nayan-ui/components';
import { useEffect, useRef, useState } from "react";
import { AlertTypes, NAlert, NButton, NDialog, NLink } from "@/components/ui";
import { DialogSize } from "@/components/ui";
import { Download, X } from "@/design/Icons";
import {
  END_CREDIT_SECONDS,
  END_CREDIT_TITLE,
  EXPORT_FORMATS,
  ExportCanceledError,
  exportProject,
  findFormat,
  isFormatSupported,
  probeExportBytes,
  suggestBitrate,
} from "../engine/exporter";
import type { ExportProgress } from "../engine/exporter";
import { pausePlayback, player } from "../engine/playerInstance";
import { download, formatBytes } from "../lib/utils";
import { readEditorState, timelineDurationUs, useEditor } from "../store/editor";
import { US } from "../types";
import type { ExportSettings } from "../types";
import { SelectField, ToggleChip } from "./controls";

/** Matches the exporter's mix rate, for the WAV size estimate. */
const MIX_SAMPLE_RATE = 48_000;

/** How long to let the settings settle before measuring the file size. */
const PROBE_DEBOUNCE_MS = 350;
const PROBE_BUDGET_MS = 2500;

interface ExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExportDialog = ({ isOpen, onClose }: ExportDialogProps) => (
  <NDialog isOpen={isOpen} title="Export video" size={DialogSize.SM} onClose={onClose}>
    {isOpen ? <ExportForm onClose={onClose} /> : null}
  </NDialog>
);

const QUALITY_OPTIONS = [
  { value: "1.6", label: "Maximum" },
  { value: "1.2", label: "High" },
  { value: "1", label: "Balanced" },
  { value: "0.7", label: "Small file" },
];

const ExportForm = ({ onClose }: { onClose: () => void }) => {
  const project = useEditor((state) => state.project);
  const durationUs = useEditor((state) => timelineDurationUs(state.clips));
  const inPointUs = useEditor((state) => state.inPointUs);
  const outPointUs = useEditor((state) => state.outPointUs);

  const [formatId, setFormatId] = useState("mp4");
  /** Probed on open so a container only offers itself if it can actually encode here. */
  const [supported, setSupported] = useState<Record<string, boolean>>({});
  const [quality, setQuality] = useState("1.2");
  const [includeAudio, setIncludeAudio] = useState(true);
  const [endCredit, setEndCredit] = useState(true);
  const [useRange, setUseRange] = useState(inPointUs !== null || outPointUs !== null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const running = progress !== null && progress.stage !== "done";
  /** Measured by a probe encode, and thrown away when any input to it changes. */
  const [measured, setMeasured] = useState<{ key: string; bytes: number } | null>(null);
  const [measuring, setMeasuring] = useState(false);
  const probeRef = useRef<AbortController | null>(null);
  /** Set once a probe has proved too slow here to keep doing automatically. */
  const autoProbeOff = useRef(false);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      abortRef.current = null;
      probeRef.current?.abort();
      probeRef.current = null;
    },
    [],
  );

  const availableFormats = EXPORT_FORMATS.filter((option) => supported[option.id] !== false);
  const format = availableFormats.find((option) => option.id === formatId) ?? availableFormats[0] ?? findFormat(formatId);
  const canExport = supported[format.id] === true;
  const audioOnly = format.kind === "audio";

  const { fps } = project;
  // Encoders want even dimensions; odd values fail on several codecs.
  const evenWidth = Math.max(2, Math.round(project.width / 2) * 2);
  const evenHeight = Math.max(2, Math.round(project.height / 2) * 2);
  const bitrate = Math.round(suggestBitrate(evenWidth, evenHeight, fps) * Number(quality));

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const entries = await Promise.all(
        EXPORT_FORMATS.map(
          async (option) =>
            [option.id, await isFormatSupported(option, evenWidth, evenHeight)] as const,
        ),
      );
      if (!cancelled) setSupported(Object.fromEntries(entries));
    })();
    return () => {
      cancelled = true;
    };
    // Probed once for the size the dialog opened at; re-probing per keystroke
    // would spin up encoders on every change for no practical benefit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rangeStart = useRange ? Math.min(inPointUs ?? 0, durationUs) : 0;
  const rangeEnd = useRange ? Math.min(outPointUs ?? durationUs, durationUs) : durationUs;
  const spanUs = Math.max(0, rangeEnd - rangeStart);
  // Bitrate x duration is a ceiling, not a prediction: WebCodecs encodes VBR and usually comes in well under.
  const VBR_TYPICAL_SHARE = 0.2;
  const exactSize = format.id === "wav";
  /* The credit is part of the file, so the length and the budget both count it. */
  const creditSeconds = endCredit && !audioOnly ? END_CREDIT_SECONDS : 0;
  const outputSeconds = spanUs / US + creditSeconds;

  const audioBytesPerSecond = format.id === "wav" ? MIX_SAMPLE_RATE * 2 * 2 : 192_000 / 8;
  const audioBytes = audioOnly || includeAudio ? audioBytesPerSecond * outputSeconds : 0;
  const videoCeilingBytes = audioOnly ? 0 : (bitrate / 8) * outputSeconds;
  const ceilingBytes = audioBytes + videoCeilingBytes;
  const likelyBytes = audioBytes + videoCeilingBytes * VBR_TYPICAL_SHARE;
  /** A range only says something where the video track is the uncertain part. */
  const showRange = !audioOnly && videoCeilingBytes > 0;

  const settings: ExportSettings = {
    width: evenWidth,
    height: evenHeight,
    fps,
    bitrate,
    audioBitrate: 192_000,
    includeAudio,
    endCredit,
    rangeUs: useRange ? { startUs: rangeStart, endUs: rangeEnd } : null,
  };

  const measureKey = JSON.stringify({ settings, formatId: format.id, spanUs });
  const measuredBytes = measured?.key === measureKey ? measured.bytes : null;

  useEffect(() => {
    if (!canExport || !showRange || running || result || autoProbeOff.current) return;

    const timer = setTimeout(() => {
      const controller = new AbortController();
      probeRef.current = controller;
      setMeasuring(true);
      const began = performance.now();

      void (async () => {
        try {
          const state = readEditorState();
          const bytes = await probeExportBytes(
            { project: state.project, tracks: state.tracks, clips: state.clips },
            settings,
            timelineDurationUs(state.clips),
            format.id,
            controller.signal,
          );
          if (controller.signal.aborted) return;
          if (performance.now() - began > PROBE_BUDGET_MS) autoProbeOff.current = true;
          if (bytes !== null) setMeasured({ key: measureKey, bytes });
        } catch {
          // A size estimate is optional. The bitrate estimate remains available.
        } finally {
          if (probeRef.current === controller) {
            probeRef.current = null;
            setMeasuring(false);
          }
          // The probe drove decoders of its own; put a clean frame back.
          player.refresh();
        }
      })();
    }, PROBE_DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      probeRef.current?.abort();
    };
    // `settings` is rebuilt every render; `measureKey` is its stable digest.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measureKey, showRange, running, canExport, result]);

  const runExport = async () => {
    const state = readEditorState();
    if (!canExport || spanUs <= 0 || abortRef.current) return;

    pausePlayback();

    const controller = new AbortController();
    abortRef.current = controller;
    setResult(null);
    setError(null);
    setProgress({ stage: "preparing", progress: 0, message: "Starting…" });
    // A probe would fight the export for the same decoders and encoders.
    probeRef.current?.abort();

    try {
      const blob = await exportProject(
        { project: state.project, tracks: state.tracks, clips: state.clips },
        settings,
        timelineDurationUs(state.clips),
        setProgress,
        controller.signal,
        format.id,
      );
      const filename = `${state.project.name.replace(/[^\w\-. ]+/g, "_") || "export"}.${format.extension}`;
      setResult({ blob, filename });
      // Hand the file over immediately; the dialog keeps a link for a second go.
      download(blob, filename);
    } catch (error) {
      if (!(error instanceof ExportCanceledError)) {
        setError(error instanceof Error ? error.message : "The export could not be completed.");
      }
      setProgress(null);
    } finally {
      abortRef.current = null;
      // Decoders were driven hard during export; drop back to a clean frame.
      player.refresh();
    }
  };

  return (
    <NView tag="div" className="space-y-3">
      <NView tag="div" className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2">
        <SelectField
          label="Quality"
          value={quality}
          options={QUALITY_OPTIONS}
          disabled={running || audioOnly}
          onChange={setQuality}
        />
        <SelectField
          label="Format"
          value={format.id}
          options={availableFormats.map(
            (option) => ({
              value: option.id,
              label: `${option.label} — ${option.detail}`,
            }),
          )}
          disabled={running}
          onChange={setFormatId}
        />
      </NView>

      <NView tag="div" className="flex gap-1.5">
        {!audioOnly && (
          <ToggleChip
            active={includeAudio}
            disabled={running}
            onClick={() => setIncludeAudio((value) => !value)}
            label="Include the audio mix"
            className="flex-1"
          >
            {includeAudio ? "Audio on" : "Audio off"}
          </ToggleChip>
        )}
        {!audioOnly && (
          <ToggleChip
            active={endCredit}
            disabled={running}
            onClick={() => setEndCredit((value) => !value)}
            label={`Append a ${END_CREDIT_SECONDS}s ${END_CREDIT_TITLE} card after the last frame`}
            className="flex-1"
          >
            {endCredit ? "Credits on" : "Credits off"}
          </ToggleChip>
        )}
        <ToggleChip
          active={useRange}
          disabled={running}
          onClick={() => setUseRange((value) => !value)}
          label="Export only the marked in/out range"
          className="flex-1"
        >
          {useRange ? "In/out range" : "Whole timeline"}
        </ToggleChip>
      </NView>

      <NView tag="dl" className="rounded-lg bg-surface-secondary px-3 py-2 text-xs">
        <Row
          label="Output"
          value={
            audioOnly ? `${format.label} · audio only` : `${evenWidth} × ${evenHeight} · ${fps} fps`
          }
        />
        <Row
          label="Duration"
          value={
            creditSeconds > 0
              ? `${outputSeconds.toFixed(1)}s · ${creditSeconds}s credit`
              : `${outputSeconds.toFixed(1)}s`
          }
        />
        {!audioOnly && (
          <Row label="Bitrate" value={`${(bitrate / 1_000_000).toFixed(1)} Mbps ceiling`} />
        )}
        <Row
          label={exactSize || measuredBytes !== null ? "Size" : "Size estimate"}
          value={
            measuredBytes !== null
              ? `≈ ${formatBytes(measuredBytes)}${measuring ? " · remeasuring" : ""}`
              : showRange
                ? `${formatBytes(likelyBytes)} – ${formatBytes(ceilingBytes)}${measuring ? " · measuring" : ""}`
                : formatBytes(ceilingBytes)
          }
        />
      </NView>
      {!exactSize && (
        <NText tag="p" className="-mt-1 px-3 text-[10px] leading-relaxed text-muted">
          {measuredBytes !== null
            ? "Measured by encoding three short windows of this timeline at these settings — within a few percent unless the footage changes character partway through."
            : showRange
              ? "Variable bitrate, so the file lands somewhere in that range — stills and titles near the low end, motion and grain near the high one."
              : "Variable bitrate, so the file can finish under this figure."}
        </NText>
      )}

      {progress && (
        <NView tag="div">
          <NView tag="div" className="mb-1 flex items-center justify-between text-xs">
            <NText tag="span" className="truncate text-muted">{progress.message}</NText>
            <NText tag="span" className="shrink-0 font-mono tabular-nums text-foreground">
              {Math.round(progress.progress * 100)}%
            </NText>
          </NView>
          <NView
            tag="progress"
            aria-label="Export progress"
            max={100}
            value={Math.round(progress.progress * 100)}
            className="block h-2 w-full appearance-none overflow-hidden rounded-full border-0 bg-surface-tertiary [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-surface-tertiary [&::-webkit-progress-value]:bg-accent"
          />
          {progress.fps !== undefined && (
            <NText tag="p" className="mt-1 text-[10px] tabular-nums text-muted">
              {progress.fps.toFixed(1)} fps
              {progress.etaSeconds !== undefined &&
                progress.etaSeconds > 1 &&
                ` · about ${formatEta(progress.etaSeconds)} left`}
            </NText>
          )}
        </NView>
      )}

      {result && (
        <NAlert
          type={AlertTypes.SUCCESS}
          title={`${result.filename} · ${formatBytes(result.blob.size)}`}
          className="text-xs"
          titleClassName="truncate text-xs"
          actions={
            <NLink
              href="#"
              onPress={(event) => {
                event.preventDefault();
                download(result.blob, result.filename);
              }}
              className="shrink-0 text-xs font-medium"
            >
              Save again
            </NLink>
          }
        />
      )}

      {error && <NAlert type={AlertTypes.ERROR} title="Export failed" message={error} />}

      {availableFormats.length === 0 && (
        <NAlert type={AlertTypes.WARNING} message="This browser cannot encode the available formats at these settings." />
      )}

      <NView tag="div" className="flex justify-end gap-2 pt-1">
        {running ? (
          <NButton isOutline onClick={() => abortRef.current?.abort()}>
            <X className="mr-1.5 h-4 w-4" />
            Cancel
          </NButton>
        ) : (
          <>
            <NButton isOutline onClick={onClose}>
              Close
            </NButton>
            <NButton onClick={() => void runExport()} disabled={!canExport || spanUs <= 0}>
              <Download className="mr-1.5 h-4 w-4" />
              {result ? "Export again" : "Export"}
            </NButton>
          </>
        )}
      </NView>
    </NView>
  );
};

const formatEta = (seconds: number) =>
  seconds < 60
    ? `${Math.ceil(seconds)}s`
    : `${Math.floor(seconds / 60)}m ${Math.ceil(seconds % 60)}s`;

const Row = ({ label, value }: { label: string; value: string }) => (
  <NView tag="div" className="flex justify-between py-0.5">
    <NText tag="dt" className="text-muted">{label}</NText>
    <NText tag="dd" className="font-mono tabular-nums text-foreground">{value}</NText>
  </NView>
);
