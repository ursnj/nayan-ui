import { NView, NText } from 'nayan-ui/components';
import { memo, useEffect, useRef } from "react";
import { cn } from "@/design/classNames";
import { Link2, Lock, Music, Type, VolumeX } from "../editorIcons";
import { useHeldInteraction } from "../../lib/shortcuts";
import { readEditorState } from "../../store/editor";
import { TRANSITION_LABELS, US, isMediaClip, isTextClip } from "../../types";
import type { Clip, MediaClip } from "../../types";
import { TRIM_HANDLE_WIDTH } from "./constants";
import { useFilmstrip, useWaveform } from "./useClipPreviews";

export type TrimEdge = "start" | "end";

/** Assumed shape for an asset that never reported one. */
export const DEFAULT_ASPECT = 16 / 9;

export interface ClipPreview {
  poster: string | null;
  aspect: number;
  durationUs: number;
}

interface ClipViewProps {
  clip: Clip;
  pxPerSec: number;
  rowHeight: number;
  selected: boolean;
  trackLocked: boolean;
  preview: ClipPreview | null;
  onSelect: (clip: Clip, additive: boolean) => void;
  onMoveStart: (clip: Clip, event: React.PointerEvent) => void;
  onTrimStart: (clip: Clip, event: React.PointerEvent, edge: TrimEdge) => void;
  onContextMenu: (clip: Clip, event: React.MouseEvent | React.KeyboardEvent) => void;
}

// Memoised per clip: the parent's callbacks must stay stable, or a drag re-renders every clip on the timeline.
export const ClipView = memo(
  ({
    clip,
    pxPerSec,
    rowHeight,
    selected,
    trackLocked,
    preview,
    onSelect,
    onMoveStart,
    onTrimStart,
    onContextMenu,
  }: ClipViewProps) => {
    const left = (clip.startUs / US) * pxPerSec;
    const width = Math.max(3, (clip.durationUs / US) * pxPerSec);
    const locked = trackLocked || clip.locked;
    const held = useHeldInteraction();

    return (
      <NView<'div'> tag="div"
        role="button"
        tabIndex={0}
        aria-label={`${clip.name} clip — arrow keys move it, shift for a second`}
        aria-pressed={selected}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          const additive = event.shiftKey || event.metaKey || event.ctrlKey;
          if (!selected || additive) onSelect(clip, additive);
          if (!locked && (!selected || !additive)) onMoveStart(clip, event);
        }}
        onContextMenu={(event) => onContextMenu(clip, event)}
        onKeyDown={(event) => {
          if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
            onContextMenu(clip, event);
            return;
          }
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onSelect(clip, event.shiftKey);
            return;
          }

          const horizontal = event.key === "ArrowLeft" || event.key === "ArrowRight";
          const vertical = event.key === "ArrowUp" || event.key === "ArrowDown";
          if ((!horizontal && !vertical) || event.metaKey || event.ctrlKey || event.altKey) return;

          // Claims the key from the global handler, which would scrub instead.
          event.preventDefault();
          if (locked) return;

          const state = readEditorState();
          if (!state.selectedClipIds.includes(clip.id)) onSelect(clip, false);

          // One undo entry for the whole hold, as with a drag.
          held.begin();

          if (vertical) {
            readEditorState().shiftSelectionTrack(event.key === "ArrowUp" ? -1 : 1);
            return;
          }

          const fps = Math.max(1, readEditorState().project.fps);
          const frames = event.shiftKey ? Math.round(fps) : 1;
          readEditorState().nudgeSelection(
            (event.key === "ArrowLeft" ? -1 : 1) * Math.round((US / fps) * frames),
          );
        }}
        onKeyUp={held.end}
        onBlur={held.end}
        data-clip-id={clip.id}
        style={{ left, width, borderColor: selected ? undefined : `${clip.color}66` }}
        className={cn(
          "group absolute top-1 select-none overflow-hidden rounded-md border text-left transition-shadow",
          locked ? "cursor-not-allowed" : "cursor-grab active:cursor-grabbing",
          selected ? "z-20 border-accent ring-2 ring-accent/70 shadow-sm shadow-accent/10" : "z-10 hover:shadow-sm hover:shadow-accent/10",
        )}
      >
        <NView tag="div" style={{ height: rowHeight - 8 }} className="relative w-full">
          <ClipBody clip={clip} width={width} height={rowHeight - 8} preview={preview} />

          <NText tag="span" className="absolute inset-x-0 bottom-0 h-0.5" style={{ background: clip.color }} />

          <FadeOverlay clip={clip} width={width} pxPerSec={pxPerSec} />

          {clip.transitionIn && width > 30 && (
            <NView tag="div"
              title={TRANSITION_LABELS[clip.transitionIn.kind]}
              style={{ width: Math.min(width, (clip.transitionIn.durationUs / US) * pxPerSec) }}
              className="pointer-events-none absolute inset-y-0 left-0 border-r border-white/40 bg-gradient-to-r from-white/35 to-transparent"
            />
          )}

          <NView tag="div"
            className={cn(
              "pointer-events-none absolute inset-x-0 top-0 flex items-center gap-1 truncate bg-gradient-to-b from-black/60 to-transparent px-1.5 py-0.5",
              width < 44 && "hidden",
            )}
          >
            <ClipIcon clip={clip} />
            <NText tag="span"
              data-clarity-mask="true"
              className="truncate text-[10px] font-medium text-white drop-shadow"
            >
              {clip.name}
            </NText>
            {clip.groupId && <Link2 className="h-3 w-3 shrink-0 text-white/70" />}
            {clip.locked && <Lock className="h-3 w-3 shrink-0 text-white/70" />}
            {isMediaClip(clip) && clip.kind !== "image" && (clip.muted || clip.volume === 0) && (
              <VolumeX className="h-3 w-3 shrink-0 text-white/70" />
            )}
            {isMediaClip(clip) && clip.speed !== 1 && (
              <NText tag="span" className="shrink-0 text-[9px] text-white/80">{clip.speed}×</NText>
            )}
            {isMediaClip(clip) && clip.reversed && (
              <NText tag="span" className="shrink-0 text-[9px] text-white/80">REV</NText>
            )}
          </NView>
        </NView>

        {!locked && (
          <>
            <TrimHandle side="start" onPointerDown={(event) => onTrimStart(clip, event, "start")} />
            <TrimHandle side="end" onPointerDown={(event) => onTrimStart(clip, event, "end")} />
          </>
        )}
      </NView>
    );
  },
);

ClipView.displayName = "ClipView";

const ClipIcon = ({ clip }: { clip: Clip }) => {
  const className = "h-3 w-3 shrink-0 text-white";
  if (isTextClip(clip)) return <Type className={className} />;
  if (clip.kind === "audio") return <Music className={className} />;
  return null;
};

const TrimHandle = ({
  side,
  onPointerDown,
}: {
  side: TrimEdge;
  onPointerDown: (event: React.PointerEvent) => void;
}) => (
  <NView<'div'> tag="div"
    role="separator"
    aria-label={`Trim clip ${side}`}
    onPointerDown={(event) => {
      if (event.button !== 0) return;
      // Stop the clip body from starting a move drag.
      event.stopPropagation();
      onPointerDown(event);
    }}
    style={{ width: TRIM_HANDLE_WIDTH }}
    className={cn(
      "absolute inset-y-0 z-20 cursor-ew-resize transition-colors hover:bg-accent/80",
      side === "start" ? "left-0" : "right-0",
    )}
  >
    <NText tag="span"
      className={cn(
        "absolute top-1/2 h-4 w-0.5 -translate-y-1/2 rounded bg-white/0 group-hover:bg-white/70",
        side === "start" ? "left-1" : "right-1",
      )}
    />
  </NView>
);

const ClipBody = ({
  clip,
  width,
  height,
  preview,
}: {
  clip: Clip;
  width: number;
  height: number;
  preview: ClipPreview | null;
}) => {
  if (isTextClip(clip)) {
    return (
      <NView tag="div" className="flex h-full items-center px-2 pt-3" style={{ background: `${clip.color}33` }}>
        <NText tag="span" className="truncate text-[11px] text-foreground/80">{clip.text.split("\n")[0]}</NText>
      </NView>
    );
  }
  if (clip.kind === "audio") return <Waveform clip={clip} width={width} height={height} assetDurationUs={preview?.durationUs} />;
  return <Filmstrip clip={clip} width={width} height={height} preview={preview} />;
};

const Filmstrip = ({
  clip,
  width,
  height,
  preview,
}: {
  clip: MediaClip;
  width: number;
  height: number;
  preview: ClipPreview | null;
}) => {
  const aspect = preview?.aspect ?? DEFAULT_ASPECT;
  const poster = preview?.poster ?? null;
  const { frames, tileWidth, tileCount } = useFilmstrip(clip, width, height, aspect);

  // Render one repeated background per decoded frame, regardless of the clip's zoomed width.
  const strip = frames.length > 0 ? frames : [poster];
  return (
    <NView tag="div" className="flex h-full w-full overflow-hidden bg-surface-tertiary">
      {strip.map((_, index) => {
        const startTile = Math.ceil(index * tileCount / strip.length);
        const endTile = Math.ceil((index + 1) * tileCount / strip.length);
        const frame = strip[clip.reversed ? strip.length - 1 - index : index] || poster;
        return (
          <NView
            tag="div"
            key={index}
            style={{
              width: (endTile - startTile) * tileWidth,
              backgroundImage: frame ? `url(${frame})` : undefined,
              backgroundSize: `${tileWidth}px 100%`,
            }}
            className="h-full shrink-0 bg-repeat-x"
          />
        );
      })}
    </NView>
  );
};

const MAX_WAVEFORM_PX = 2048;

const Waveform = ({ clip, width, height, assetDurationUs }: {
  clip: MediaClip;
  width: number;
  height: number;
  assetDurationUs?: number;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const peaks = useWaveform(clip.assetId, true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssWidth = Math.min(MAX_WAVEFORM_PX, Math.max(1, Math.round(width)));
    const cssHeight = height;
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, cssWidth, cssHeight);
    if (!peaks || peaks.length === 0) return;

    // Map the clip's source range onto the asset-wide peak array.
    const sourceStart = clip.inUs;
    const sourceEnd = clip.inUs + clip.durationUs * clip.speed;
    const totalUs = Math.max(1, assetDurationUs ?? sourceEnd);

    const middle = cssHeight / 2;
    const barWidth = 2;
    context.fillStyle = `${clip.color}dd`;

    for (let x = 0; x < cssWidth; x += barWidth) {
      const position = (x + 0.5) / cssWidth;
      const ratio = clip.reversed ? 1 - position : position;
      const sourceUs = sourceStart + (sourceEnd - sourceStart) * ratio;
      const index = Math.min(
        peaks.length - 1,
        Math.max(0, Math.floor((sourceUs / totalUs) * peaks.length)),
      );
      const amplitude = peaks[index] * (cssHeight * 0.42);
      context.fillRect(x, middle - amplitude, barWidth - 0.5, amplitude * 2 || 1);
    }
  }, [peaks, width, height, assetDurationUs, clip.inUs, clip.durationUs, clip.speed, clip.reversed, clip.color]);

  return (
    <NView tag="canvas" ref={canvasRef} className="h-full w-full" style={{ background: `${clip.color}22` }} />
  );
};

/** Visualises the fade ramps as translucent wedges, like a NLE's rubber band. */
const FadeOverlay = ({
  clip,
  width,
  pxPerSec,
}: {
  clip: Clip;
  width: number;
  pxPerSec: number;
}) => {
  const fadeInPx = Math.min(width, (clip.fadeInUs / US) * pxPerSec);
  const fadeOutPx = Math.min(width - fadeInPx, (clip.fadeOutUs / US) * pxPerSec);
  if (fadeInPx <= 0 && fadeOutPx <= 0) return null;

  return (
    <NView tag="div" className="pointer-events-none absolute inset-0" aria-hidden="true">
      {fadeInPx > 0 && (
        <NView tag="div"
          className="absolute inset-y-0 left-0 bg-black/60"
          style={{ width: fadeInPx, clipPath: "polygon(0 0, 100% 0, 0 100%)" }}
        />
      )}
      {fadeOutPx > 0 && (
        <NView tag="div"
          className="absolute inset-y-0 right-0 bg-black/60"
          style={{ width: fadeOutPx, clipPath: "polygon(0 0, 100% 0, 100% 100%)" }}
        />
      )}
    </NView>
  );
};
