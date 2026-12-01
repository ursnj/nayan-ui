import { EDITOR_PANEL } from '../editorControls';
import { NPress, NView, NText } from 'nayan-ui/components';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EditorButton, EditorSlider } from "../editorControls";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Grid3x3,
  Maximize,
  Minimize,
  MousePointer2,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from "../editorIcons";
import { pausePlayback, player, seekTo, stepFrames, togglePlayback } from "../../engine/playerInstance";
import { clamp, download, formatTimecode } from "../../lib/utils";
import { isClipLocked, primarySelectedClip, readEditorState, timelineDurationUs, useEditor } from "../../store/editor";
import { US } from "../../types";
import { EditorTooltip, IconButton } from "../controls";
import { TransformOverlay } from "./TransformOverlay";

export const PreviewPanel = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const project = useEditor((state) => state.project);
  const isPlaying = useEditor((state) => state.isPlaying);
  const durationUs = useEditor((state) => timelineDurationUs(state.clips));
  const clips = useEditor((state) => state.clips);
  const tracks = useEditor((state) => state.tracks);
  const selected = useEditor(primarySelectedClip);

  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [showOverlay, setShowOverlay] = useState(true);
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [loop, setLoop] = useState(false);
  const [displaySize, setDisplaySize] = useState({ width: 0, height: 0 });
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    player.attach(canvasRef.current);
    return () => {
      pausePlayback();
      player.attach(null);
    };
  }, []);

  useEffect(() => {
    player.audio.setVolume(muted ? 0 : volume / 100);
  }, [muted, volume]);

  useEffect(() => {
    if (readEditorState().playheadUs > durationUs) seekTo(durationUs);
    else player.refresh();
  }, [clips, tracks, project, durationUs]);

  // The player owns the end-of-playback moment, so it owns looping too.
  useEffect(() => {
    player.setLoop(loop);
  }, [loop]);

  // The transform overlay works in CSS pixels, so it needs the rendered size.
  useLayoutEffect(() => {
    const element = frameRef.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) setDisplaySize({ width: rect.width, height: rect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
      return;
    }
    void stageRef.current?.requestFullscreen().catch(() => undefined);
  }, []);

  const snapshot = useCallback(() => {
    void player.captureFrame().then((blob) => {
      if (blob) download(blob, `${project.name.replace(/[^\w\-. ]+/g, "_") || "frame"}.png`);
    });
  }, [project.name]);

  const overlayVisible =
    showOverlay && selected !== null && selected.kind !== "audio" &&
    !isClipLocked(selected, tracks) && displaySize.width > 0;

  return (
    <NView tag="section" className={`${EDITOR_PANEL} @container flex min-h-0 min-w-0 flex-1 flex-col`}>
      <NView tag="div" className="flex items-center gap-1 border-b border-border bg-surface px-2 py-1">
        <IconButton
          label="Transform handles"
          onClick={() => setShowOverlay((value) => !value)}
          active={showOverlay}
        >
          <MousePointer2 className="h-4 w-4" />
        </IconButton>
        <IconButton
          label="Safe zones"
          onClick={() => setShowSafeZones((value) => !value)}
          active={showSafeZones}
        >
          <Square className="h-4 w-4" />
        </IconButton>
        <IconButton label="Grid" onClick={() => setShowGrid((value) => !value)} active={showGrid}>
          <Grid3x3 className="h-4 w-4" />
        </IconButton>

        <NText tag="span" className="mx-1 h-4 w-px bg-separator" />

        <IconButton label="Save current frame as PNG" onClick={snapshot}>
          <Camera className="h-4 w-4" />
        </IconButton>

        <NText tag="span" className="ml-auto hidden whitespace-nowrap font-mono text-[10px] tabular-nums text-muted @[420px]:inline">
          {project.width} × {project.height} · {project.fps}fps
        </NText>
      </NView>

      <NView tag="div"
        ref={stageRef}
        className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-background [container-type:size]"
      >
        <NView tag="div"
          ref={frameRef}
          className="checkerboard [background-image:linear-gradient(45deg,_hsl(0_0%_50%_/_0.18)_25%,_transparent_25%),_linear-gradient(-45deg,_hsl(0_0%_50%_/_0.18)_25%,_transparent_25%),_linear-gradient(45deg,_transparent_75%,_hsl(0_0%_50%_/_0.18)_75%),_linear-gradient(-45deg,_transparent_75%,_hsl(0_0%_50%_/_0.18)_75%)] [background-size:16px_16px] [background-position:0_0,_0_8px,_8px_-8px,_-8px_0] relative overflow-hidden"
          style={{
            width: `min(100cqw, ${100 * project.width / project.height}cqh)`,
            aspectRatio: `${project.width} / ${project.height}`,
          }}
        >
          <NView tag="canvas"
            ref={canvasRef}
            width={project.width}
            height={project.height}
            data-clarity-mask="true"
            className="block h-full w-full"
          />

          {showSafeZones && (
            <NView tag="div" className="pointer-events-none absolute inset-0">
              <NView tag="div" className="absolute inset-[5%] border border-white/40" />
              <NView tag="div" className="absolute inset-[10%] border border-dashed border-white/30" />
            </NView>
          )}

          {showGrid && (
            <NView tag="div" className="pointer-events-none absolute inset-0">
              <NView tag="div" className="absolute inset-y-0 left-1/3 w-px bg-white/20" />
              <NView tag="div" className="absolute inset-y-0 left-2/3 w-px bg-white/20" />
              <NView tag="div" className="absolute inset-x-0 top-1/3 h-px bg-white/20" />
              <NView tag="div" className="absolute inset-x-0 top-2/3 h-px bg-white/20" />
            </NView>
          )}

          {overlayVisible && (
            <TransformOverlay
              clip={selected}
              project={project}
              displayWidth={displaySize.width}
              displayHeight={displaySize.height}
            />
          )}

          {durationUs === 0 && (
            <NView tag="div" className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40">
              <NText tag="p" className="px-4 text-center text-sm text-white/60">
                Add media to the timeline to start editing
              </NText>
            </NView>
          )}
        </NView>
      </NView>

      <NView tag="div" className="flex items-center gap-1 border-t border-border bg-surface px-3 py-1.5">
        <NText tag="span" className="hidden @[470px]:contents">
          <IconButton label="Jump to start (Home)" onClick={() => seekTo(0)}>
            <SkipBack className="h-4 w-4" />
          </IconButton>
        </NText>
        <IconButton label="Previous frame (←)" onClick={() => stepFrames(-1)}>
          <ChevronLeft className="h-4 w-4" />
        </IconButton>

        <EditorTooltip message={isPlaying ? "Pause" : "Play"}>
          <EditorButton
            onClick={() => void togglePlayback()}
            disabled={durationUs === 0}
            aria-label={isPlaying ? "Pause" : "Play"}
            className="mx-1 h-8 w-8 rounded-full px-0 py-0 [&_svg]:shrink-0"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </EditorButton>
        </EditorTooltip>

        <IconButton label="Next frame (→)" onClick={() => stepFrames(1)}>
          <ChevronRight className="h-4 w-4" />
        </IconButton>
        <NText tag="span" className="hidden @[470px]:contents">
          <IconButton label="Jump to end (End)" onClick={() => seekTo(durationUs)}>
            <SkipForward className="h-4 w-4" />
          </IconButton>
        </NText>
        <IconButton label="Loop playback" onClick={() => setLoop((value) => !value)} active={loop}>
          <Repeat className="h-4 w-4" />
        </IconButton>

        <TimeReadout durationUs={durationUs} fps={project.fps} />

        <NView tag="div" className="ml-auto flex min-w-0 items-center gap-2">
          <EditorSlider
            value={volume}
            min={0}
            max={100}
            showOutput={false}
            onChange={setVolume}
            sliderClassName="block h-4"
            className="mb-0 hidden w-16 @[370px]:block @[600px]:w-24"
            aria-label="Preview volume"
          />
          <IconButton
            label={muted ? "Unmute" : "Mute"}
            onClick={() => setMuted((value) => !value)}
            active={muted}
          >
            {muted || volume === 0 ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </IconButton>
          <IconButton
            label={fullscreen ? "Exit full screen" : "Full screen"}
            onClick={toggleFullscreen}
            active={fullscreen}
          >
            {fullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </IconButton>
        </NView>
      </NView>
    </NView>
  );
};

const TimeReadout = ({ durationUs, fps }: { durationUs: number; fps: number }) => {
  const playheadUs = useEditor((state) => state.playheadUs);
  /** Non-null while typing; the playhead is ignored until the edit resolves. */
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft === null) return;
    const parsed = parseTimecode(draft, fps);
    setDraft(null);
    if (parsed !== null) seekTo(clamp(parsed, 0, durationUs));
  };

  if (draft !== null) {
    return (
      <NView<'input'> tag="input"
        value={draft}
        autoFocus
        onFocus={(event) => event.target.select()}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commit();
          }
          if (event.key === "Escape") {
            event.preventDefault();
            setDraft(null);
          }
        }}
        aria-label="Go to time"
        className="ml-3 w-[5.5rem] shrink-0 rounded border border-accent bg-surface-secondary px-1 py-0.5 font-mono text-xs tabular-nums text-foreground outline-none"
      />
    );
  }

  return (
    <NPress
      type="button"
      onPress={() => setDraft(formatTimecode(playheadUs, true, fps))}
      title="Click to jump to a time — mm:ss:ff, mm:ss, or plain seconds"
      className="ml-3 inline-block shrink-0 whitespace-nowrap rounded px-1 font-mono text-xs tabular-nums text-muted transition-colors hover:bg-default"
    >
      <NText tag="span" className="text-foreground">{formatTimecode(playheadUs, true, fps)}</NText>
      <NText tag="span" className="mx-1 hidden opacity-50 @[560px]:inline">/</NText>
      <NText tag="span" className="hidden @[560px]:inline">{formatTimecode(durationUs, true, fps)}</NText>
    </NPress>
  );
};

const parseTimecode = (text: string, fps: number): number | null => {
  const parts = text.trim().split(":");
  if (parts.length > 4 || parts.some((part) => part.trim() === "")) return null;

  const numbers = parts.map((part) => Number(part));
  if (numbers.some((value) => !Number.isFinite(value) || value < 0)) return null;

  const [seconds, frames] =
    numbers.length === 1
      ? [numbers[0], 0]
      : numbers.length === 2
        ? [numbers[0] * 60 + numbers[1], 0]
        : numbers.length === 3
          ? [numbers[0] * 60 + numbers[1], numbers[2]]
          : [numbers[0] * 3600 + numbers[1] * 60 + numbers[2], numbers[3]];

  return Math.round((seconds + frames / Math.max(1, fps)) * US);
};
