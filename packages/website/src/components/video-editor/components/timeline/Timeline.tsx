import { EDITOR_PANEL } from '../editorControls';
import { NView, NText } from 'nayan-ui/components';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { EditorButton } from "../editorControls";
import { cn } from "@/design/classNames";
import {
  Copy,
  Expand,
  Film,
  FlipHorizontal,
  FlipVertical,
  Group,
  Link2,
  Lock,
  Magnet,
  SquareMousePointer,
  Music,
  Plus,
  Ratio,
  Scaling,
  Split,
  Trash2,
  Ungroup,
  ZoomIn,
  ZoomOut,
} from "../editorIcons";
import { seekTo } from "../../engine/playerInstance";
import { MOD_LABEL, useCommand } from "../../lib/shortcuts";
import { clamp } from "../../lib/utils";
import { canSplitAt, isClipLocked, readEditorState, timelineDurationUs, useEditor } from "../../store/editor";
import { MEDIA_FIT_LABELS, US, clipEndUs, isMediaClip } from "../../types";
import type { Clip, MediaFit, Track } from "../../types";
import { IconButton, SegmentedControl } from "../controls";
import { ClipView, DEFAULT_ASPECT } from "./ClipView";
import type { ClipPreview, TrimEdge } from "./ClipView";
import { ContextMenu } from "./ContextMenu";
import type { MenuItem } from "./ContextMenu";
import { TimeRuler } from "./TimeRuler";
import { TrackHeader } from "./TrackHeader";
import {
  HEADER_WIDTH,
  RULER_HEIGHT,
  SNAP_RADIUS_PX,
  TAIL_PADDING_PX,
  VIRTUALISE_OVERSCAN_PX,
} from "./constants";

type DragState =
  | { kind: "scrub" }
  | { kind: "marquee"; originX: number; originY: number }
  | {
      kind: "move";
      clipId: string;
      grabOffsetUs: number;
      origins: { clip: Clip; trackIndex: number }[];
      earliestStartUs: number;
      originTrackIndex: number;
    }
  | { kind: "trim"; clipId: string; edge: TrimEdge; grabOffsetUs: number };

const ASSET_MIME = "application/x-nayan-asset";

const FIT_OPTIONS: { value: MediaFit; label: React.ReactNode; title: string }[] = [
  { value: "contain", label: <Ratio className="h-3.5 w-3.5" />, title: MEDIA_FIT_LABELS.contain },
  { value: "cover", label: <Expand className="h-3.5 w-3.5" />, title: MEDIA_FIT_LABELS.cover },
  { value: "stretch", label: <Scaling className="h-3.5 w-3.5" />, title: MEDIA_FIT_LABELS.stretch },
];

/** Stable empty list, so a track with no clips doesn't break row memoisation. */
const NO_CLIPS: Clip[] = [];
const QUANTISE_PX = VIRTUALISE_OVERSCAN_PX / 2;
/** The sticky head above the lanes is just the ruler. */
const HEAD_HEIGHT = RULER_HEIGHT;

export const Timeline = () => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const stopDragRef = useRef<(() => void) | null>(null);
  useEffect(() => () => stopDragRef.current?.(), []);
  const snapGuideRef = useRef<HTMLDivElement>(null);
  const [marquee, setMarquee] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuItem[] } | null>(null);
  const [viewport, setViewport] = useState({ left: 0, width: 0 });

  const tracks = useEditor((state) => state.tracks);
  const clips = useEditor((state) => state.clips);
  const selectAll = useEditor((state) => state.selectAll);
  const assets = useEditor((state) => state.assets);
  const pxPerSec = useEditor((state) => state.pxPerSec);
  const snapEnabled = useEditor((state) => state.snapEnabled);
  const rippleEnabled = useEditor((state) => state.rippleEnabled);
  const selectedClipIds = useEditor((state) => state.selectedClipIds);
  const durationUs = useEditor((state) => timelineDurationUs(state.clips));

  const selectClip = useEditor((state) => state.selectClip);
  const setSelection = useEditor((state) => state.setSelection);
  const splitAt = useEditor((state) => state.splitAt);
  const duplicateSelection = useEditor((state) => state.duplicateSelection);
  const deleteSelection = useEditor((state) => state.deleteSelection);
  const groupSelection = useEditor((state) => state.groupSelection);
  const ungroupSelection = useEditor((state) => state.ungroupSelection);
  const addTrack = useEditor((state) => state.addTrack);
  const updateTrack = useEditor((state) => state.updateTrack);
  const removeTrack = useEditor((state) => state.removeTrack);
  const updateClip = useEditor((state) => state.updateClip);
  const setSelectionFit = useEditor((state) => state.setSelectionFit);
  const toggleSelectionFlip = useEditor((state) => state.toggleSelectionFlip);
  const addClipFromAsset = useEditor((state) => state.addClipFromAsset);
  const setZoom = useEditor((state) => state.setZoom);
  const toggleSnap = useEditor((state) => state.toggleSnap);
  const toggleRipple = useEditor((state) => state.toggleRipple);
  const copySelection = useEditor((state) => state.copySelection);
  const detachAudio = useEditor((state) => state.detachAudio);

  const laneWidth = Math.max(400, viewport.width - HEADER_WIDTH);
  const projectWidth = (durationUs / US) * pxPerSec;

  const contentWidth = Math.max(
    laneWidth,
    projectWidth > laneWidth ? projectWidth + TAIL_PADDING_PX : projectWidth,
  );

  const clipsByTrack = useMemo(() => {
    const byTrack = new Map<string, Clip[]>();
    for (const clip of clips) {
      const list = byTrack.get(clip.trackId);
      if (list) list.push(clip);
      else byTrack.set(clip.trackId, [clip]);
    }
    return byTrack;
  }, [clips]);

  const previews = useMemo(
    () =>
      new Map<string, ClipPreview>(
        assets.map((asset) => [
          asset.id,
          {
            poster: asset.thumbnail,
            durationUs: asset.durationUs,
            aspect:
              asset.width > 0 && asset.height > 0 ? asset.width / asset.height : DEFAULT_ASPECT,
          },
        ]),
      ),
    [assets],
  );

  /** Cumulative row offsets, so hit-testing works with per-track heights. */
  const rowOffsets = useMemo(() => {
    const offsets: number[] = [];
    let y = 0;
    for (const track of tracks) {
      offsets.push(y);
      y += track.height;
    }
    return offsets;
  }, [tracks]);
  const tracksHeight =
    rowOffsets.length > 0
      ? rowOffsets[rowOffsets.length - 1] + tracks[tracks.length - 1].height
      : 0;

  /** Pointer x → timeline time. Accounts for scroll and the sticky header column. */
  const timeAt = useCallback((clientX: number) => {
    const element = scrollRef.current;
    if (!element) return 0;
    const rect = element.getBoundingClientRect();
    const x = clientX - rect.left + element.scrollLeft - HEADER_WIDTH;
    return Math.max(0, (x / readEditorState().pxPerSec) * US);
  }, []);

  /** Pointer y → track index, honouring each track's own height. */
  const trackIndexAt = useCallback(
    (clientY: number) => {
      const element = scrollRef.current;
      if (!element) return 0;
      const rect = element.getBoundingClientRect();
      const y = clientY - rect.top + element.scrollTop - HEAD_HEIGHT;
      const state = readEditorState();
      let index = state.tracks.length - 1;
      for (let i = 0; i < state.tracks.length; i++) {
        const top = rowOffsets[i] ?? 0;
        const bottom = top + state.tracks[i].height;
        if (y >= top && y < bottom) {
          index = i;
          break;
        }
        if (y < top) {
          index = i;
          break;
        }
      }
      return clamp(index, 0, state.tracks.length - 1);
    },
    [rowOffsets],
  );

  const snapTime = useCallback(
    (timeUs: number, excludeIds: Set<string>): { timeUs: number; snapped: boolean } => {
      const state = readEditorState();
      if (!state.snapEnabled) return { timeUs, snapped: false };

      const threshold = (SNAP_RADIUS_PX / state.pxPerSec) * US;
      let best = timeUs;
      let bestDelta = threshold;
      let snapped = false;
      const consider = (candidate: number) => {
        const delta = Math.abs(candidate - timeUs);
        if (delta < bestDelta) {
          bestDelta = delta;
          best = candidate;
          snapped = true;
        }
      };

      consider(0);
      consider(state.playheadUs);
      if (state.inPointUs !== null) consider(state.inPointUs);
      if (state.outPointUs !== null) consider(state.outPointUs);
      for (const clip of state.clips) {
        if (excludeIds.has(clip.id)) continue;
        consider(clip.startUs);
        consider(clipEndUs(clip));
      }
      return { timeUs: best, snapped };
    },
    [],
  );

  const showSnapGuide = useCallback((timeUs: number | null) => {
    const element = snapGuideRef.current;
    if (!element) return;
    if (timeUs === null) {
      element.style.opacity = "0";
      return;
    }
    element.style.opacity = "1";
    element.style.transform = `translateX(${HEADER_WIDTH + (timeUs / US) * readEditorState().pxPerSec}px)`;
  }, []);

  const handleDragMove = useCallback(
    (event: PointerEvent | React.PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const state = readEditorState();

      if (drag.kind === "scrub") {
        seekTo(timeAt(event.clientX));
        return;
      }

      if (drag.kind === "marquee") {
        const element = scrollRef.current;
        if (!element) return;
        const rect = element.getBoundingClientRect();
        const currentX = event.clientX - rect.left + element.scrollLeft;
        const currentY = event.clientY - rect.top + element.scrollTop;
        const left = Math.min(drag.originX, currentX);
        const top = Math.min(drag.originY, currentY);
        const width = Math.abs(currentX - drag.originX);
        const height = Math.abs(currentY - drag.originY);
        setMarquee({ left, top, width, height });

        // Select every clip whose box intersects the rubber band.
        const startUs = ((left - HEADER_WIDTH) / state.pxPerSec) * US;
        const endUs = ((left + width - HEADER_WIDTH) / state.pxPerSec) * US;
        const hitTracks = new Set(state.tracks.filter((track, index) => {
          const rowTop = (rowOffsets[index] ?? 0) + HEAD_HEIGHT;
          return rowTop + track.height >= top && rowTop <= top + height;
        }).map((track) => track.id));
        const hits = state.clips.filter((clip) =>
          hitTracks.has(clip.trackId) && clip.startUs < endUs && clipEndUs(clip) > startUs,
        );
        setSelection(hits.map((clip) => clip.id));
        return;
      }

      const clip = state.clips.find((entry) => entry.id === drag.clipId);
      if (!clip) return;

      if (drag.kind === "trim") {
        const snap = snapTime(timeAt(event.clientX) - drag.grabOffsetUs, new Set([clip.id]));
        state.setClipEdge(clip.id, drag.edge, snap.timeUs);
        showSnapGuide(snap.snapped ? snap.timeUs : null);
        return;
      }

      const origin = drag.origins.find((entry) => entry.clip.id === drag.clipId)?.clip;
      if (!origin) return;
      const lowerBound = origin.startUs - drag.earliestStartUs;
      const proposedStart = Math.max(lowerBound, timeAt(event.clientX) - drag.grabOffsetUs);
      const moving = new Set(drag.origins.map((entry) => entry.clip.id));
      const startSnap = snapTime(proposedStart, moving);
      const endSnap = snapTime(proposedStart + clip.durationUs, moving);
      const endAsStart = endSnap.timeUs - clip.durationUs;
      const startAllowed = startSnap.snapped && startSnap.timeUs >= lowerBound;
      const endAllowed = endSnap.snapped && endAsStart >= lowerBound;
      const useStart = startAllowed && (!endAllowed ||
        Math.abs(startSnap.timeUs - proposedStart) <= Math.abs(endAsStart - proposedStart));
      const leadStart = useStart ? startSnap.timeUs : endAllowed ? endAsStart : proposedStart;
      showSnapGuide(useStart ? startSnap.timeUs : endAllowed ? endSnap.timeUs : null);

      const deltaUs = leadStart - origin.startUs;
      const trackDelta = trackIndexAt(event.clientY) - drag.originTrackIndex;
      const canMoveTracks = drag.origins.every(({ trackIndex }) => {
        const source = state.tracks[trackIndex];
        const target = state.tracks[trackIndex + trackDelta];
        return target && target.kind === source?.kind && !target.locked;
      });

      state.moveClips(drag.origins.map(({ clip, trackIndex }) => ({
        clipId: clip.id,
        startUs: clip.startUs + deltaUs,
        trackId: canMoveTracks ? state.tracks[trackIndex + trackDelta].id : clip.trackId,
      })));
    },
    [rowOffsets, setSelection, showSnapGuide, snapTime, timeAt, trackIndexAt],
  );

  const beginDrag = useCallback(
    (drag: DragState, event: React.PointerEvent) => {
      event.preventDefault();
      stopDragRef.current?.();
      dragRef.current = drag;
      const editing = drag.kind === "move" || drag.kind === "trim";
      if (editing) readEditorState().beginInteraction();

      let pending: PointerEvent | null = null;
      let frame = 0;
      const flush = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        if (!pending) return;
        const latest = pending;
        pending = null;
        handleDragMove(latest);
      };
      const onMove = (moveEvent: PointerEvent) => {
        if (moveEvent.pointerId !== event.pointerId) return;
        pending = moveEvent;
        if (!frame) frame = requestAnimationFrame(flush);
      };
      const stop = () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        window.removeEventListener("blur", stop);
        stopDragRef.current = null;
        dragRef.current = null;
        setMarquee(null);
        showSnapGuide(null);
        if (editing) readEditorState().endInteraction();
      };
      const onUp = (upEvent: PointerEvent) => {
        if (upEvent.pointerId !== event.pointerId) return;
        flush();
        stop();
      };
      const onCancel = (cancelEvent: PointerEvent) => {
        if (cancelEvent.pointerId === event.pointerId) stop();
      };

      stopDragRef.current = stop;
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
      window.addEventListener("blur", stop);
      if (drag.kind === "scrub" || drag.kind === "marquee") handleDragMove(event);
    },
    [handleDragMove, showSnapGuide],
  );

  /** Stable, so the memoised ruler isn't re-rendered by a fresh closure. */
  const beginRulerScrub = useCallback(
    (event: React.PointerEvent) => beginDrag({ kind: "scrub" }, event),
    [beginDrag],
  );

  /** Captures where every selected clip started, so a group drag stays rigid. */
  const startMoveDrag = useCallback(
    (clip: Clip, event: React.PointerEvent) => {
      const state = readEditorState();
      const ids = new Set(state.selectedClipIds.includes(clip.id) ? state.selectedClipIds : [clip.id]);
      const indexes = new Map(state.tracks.map((track, index) => [track.id, index]));
      const origins = state.clips
        .filter((entry) => ids.has(entry.id) && !isClipLocked(entry, state.tracks))
        .map((entry) => ({ clip: entry, trackIndex: indexes.get(entry.trackId) ?? -1 }));
      const earliestStartUs = origins.reduce((earliest, entry) => Math.min(earliest, entry.clip.startUs), Infinity);
      beginDrag(
        {
          kind: "move",
          clipId: clip.id,
          grabOffsetUs: timeAt(event.clientX) - clip.startUs,
          origins,
          earliestStartUs,
          originTrackIndex: indexes.get(clip.trackId) ?? -1,
        },
        event,
      );
    },
    [beginDrag, timeAt],
  );

  const openClipMenu = useCallback(
    (clip: Clip, event: React.MouseEvent | React.KeyboardEvent) => {
      event.preventDefault();
      if (!readEditorState().selectedClipIds.includes(clip.id)) selectClip(clip.id);
      const state = readEditorState();
      const editable = state.clips.filter((item) => state.selectedClipIds.includes(item.id) && !isClipLocked(item, state.tracks));
      const locked = isClipLocked(clip, state.tracks);

      const rect = event.currentTarget.getBoundingClientRect();
      setMenu({
        x: "clientX" in event ? event.clientX : rect.left,
        y: "clientY" in event ? event.clientY : rect.bottom,
        items: [
          {
            label: "Split at playhead",
            icon: <Split className="h-3.5 w-3.5" />,
            disabled: !canSplitAt(state),
            onSelect: () => splitAt(readEditorState().playheadUs),
          },
          {
            label: "Duplicate",
            icon: <Copy className="h-3.5 w-3.5" />,
            disabled: editable.length === 0,
            onSelect: duplicateSelection,
          },
          { label: "Copy", onSelect: copySelection },
          {
            label: clip.locked ? "Unlock clip" : "Lock clip",
            icon: <Lock className="h-3.5 w-3.5" />,
            separatorBefore: true,
            onSelect: () => updateClip(clip.id, { locked: !clip.locked }),
          },
          {
            label: "Group selection",
            icon: <Group className="h-3.5 w-3.5" />,
            disabled: editable.length < 2,
            onSelect: groupSelection,
          },
          {
            label: "Ungroup",
            icon: <Ungroup className="h-3.5 w-3.5" />,
            disabled: !clip.groupId || locked,
            onSelect: ungroupSelection,
          },
          {
            label: "Detach audio",
            icon: <Link2 className="h-3.5 w-3.5" />,
            disabled: clip.kind !== "video" || locked ||
              !state.assets.some((asset) => asset.id === clip.assetId && asset.hasAudio),
            onSelect: () => detachAudio(clip.id),
          },
          {
            label: "Delete",
            icon: <Trash2 className="h-3.5 w-3.5" />,
            danger: true,
            separatorBefore: true,
            disabled: editable.length === 0,
            onSelect: () => deleteSelection(),
          },
          { label: "Ripple delete", danger: true, disabled: editable.length === 0, onSelect: () => deleteSelection(true) },
        ],
      });
    },
    [
      copySelection,
      deleteSelection,
      detachAudio,
      duplicateSelection,
      groupSelection,
      selectClip,
      splitAt,
      ungroupSelection,
      updateClip,
    ],
  );

  /* Stable per-row handlers, so `memo` on ClipView and TrackRow actually holds. */
  const handleSelectClip = useCallback(
    (clip: Clip, additive: boolean) => selectClip(clip.id, additive),
    [selectClip],
  );
  const handleTrimStart = useCallback(
    (clip: Clip, event: React.PointerEvent, edge: TrimEdge) => {
      const edgeUs = edge === "start" ? clip.startUs : clipEndUs(clip);
      beginDrag({ kind: "trim", clipId: clip.id, edge, grabOffsetUs: timeAt(event.clientX) - edgeUs }, event);
    },
    [beginDrag, timeAt],
  );
  const handleDropAsset = useCallback(
    (assetId: string, trackId: string, clientX: number) =>
      addClipFromAsset(assetId, timeAt(clientX), trackId),
    [addClipFromAsset, timeAt],
  );

  const zoomToFit = useCallback(() => {
    const element = scrollRef.current;
    const state = readEditorState();
    const total = timelineDurationUs(state.clips);
    if (!element || total <= 0) return;
    state.setZoom(((element.clientWidth - HEADER_WIDTH - 48) / total) * US);
    element.scrollLeft = 0;
  }, []);

  // Track the horizontal viewport so off-screen clips can be skipped.
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const update = () =>
      setViewport((previous) =>
        previous.left === element.scrollLeft && previous.width === element.clientWidth
          ? previous
          : { left: element.scrollLeft, width: element.clientWidth },
      );
    update();
    element.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  // Ctrl/⌘ + wheel zooms around the pointer, the convention in every NLE.
  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const state = readEditorState();
      const rect = element.getBoundingClientRect();
      const pointerX = event.clientX - rect.left + element.scrollLeft - HEADER_WIDTH;
      const timeAtPointer = pointerX / state.pxPerSec;
      const next = clamp(state.pxPerSec * (event.deltaY < 0 ? 1.12 : 1 / 1.12), 2, 800);
      state.setZoom(next);
      // Keep the instant under the cursor pinned while the scale changes.
      requestAnimationFrame(() => {
        element.scrollLeft = Math.max(
          0,
          timeAtPointer * next - (event.clientX - rect.left - HEADER_WIDTH),
        );
      });
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  // Only the timeline knows the viewport the project has to fit into.
  useCommand("zoomFit", zoomToFit);

  const rangeStartPx = Math.max(
    0,
    Math.floor(Math.max(0, viewport.left - HEADER_WIDTH - VIRTUALISE_OVERSCAN_PX) / QUANTISE_PX) *
      QUANTISE_PX,
  );
  const rangeEndPx =
    Math.ceil(
      (viewport.left + viewport.width - HEADER_WIDTH + VIRTUALISE_OVERSCAN_PX) / QUANTISE_PX,
    ) * QUANTISE_PX;
  const visibleRange = useMemo(
    () => ({ startUs: (rangeStartPx / pxPerSec) * US, endUs: (rangeEndPx / pxPerSec) * US }),
    [rangeStartPx, rangeEndPx, pxPerSec],
  );

  const videoTrackCount = tracks.filter((track) => track.kind === "video").length;
  const audioTrackCount = tracks.filter((track) => track.kind === "audio").length;

  const selectedIds = useMemo(() => new Set(selectedClipIds), [selectedClipIds]);

  const handleUpdateTrack = useCallback(
    (trackId: string, patch: Partial<Track>) => updateTrack(trackId, patch),
    [updateTrack],
  );
  const handleRemoveTrack = useCallback((trackId: string) => removeTrack(trackId), [removeTrack]);

  const frameState = useMemo(() => {
    const fits = new Set<MediaFit>();
    let editable = 0;
    let fittable = 0;
    let flippable = 0;
    let flippedH = 0;
    let flippedV = 0;

    for (const clip of clips) {
      if (!selectedIds.has(clip.id) || isClipLocked(clip, tracks)) continue;
      editable++;
      if (clip.kind === "audio") continue;
      flippable++;
      if (clip.transform.flipH) flippedH++;
      if (clip.transform.flipV) flippedV++;
      if (isMediaClip(clip)) {
        fittable++;
        fits.add(clip.fit);
      }
    }

    return {
      hasEditableSelection: editable > 0,
      fit: fits.size === 1 ? [...fits][0] : null,
      canFit: fittable > 0,
      canFlip: flippable > 0,
      flipH: flippable > 0 && flippedH === flippable,
      flipV: flippable > 0 && flippedV === flippable,
    };
  }, [clips, selectedIds, tracks]);

  return (
    <NView tag="section" className={`${EDITOR_PANEL} isolate flex h-full min-h-0 flex-col`}>
      <TimelineToolbar
        snapEnabled={snapEnabled}
        rippleEnabled={rippleEnabled}
        toggleSnap={toggleSnap}
        toggleRipple={toggleRipple}
        hasSelection={frameState.hasEditableSelection}
        canSelectAll={clips.length > selectedClipIds.length}
        onSelectAll={selectAll}
        fit={frameState.fit}
        canFit={frameState.canFit}
        onFitChange={setSelectionFit}
        canFlip={frameState.canFlip}
        flipH={frameState.flipH}
        flipV={frameState.flipV}
        onFlip={toggleSelectionFlip}
        onSplit={() => splitAt(readEditorState().playheadUs)}
        onDuplicate={duplicateSelection}
        onDelete={() => deleteSelection()}
        onAddVideoTrack={() => addTrack("video")}
        onAddAudioTrack={() => addTrack("audio")}
        onZoomIn={() => setZoom(pxPerSec * 1.4)}
        onZoomOut={() => setZoom(pxPerSec / 1.4)}
        onZoomFit={zoomToFit}
      />

      <NView<'div'> tag="div"
        ref={scrollRef}
        className="relative min-h-0 flex-1 overflow-auto"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          // Empty space: start a rubber-band selection.
          if (event.target !== event.currentTarget &&
            !(event.target instanceof HTMLElement && event.target.hasAttribute("data-timeline-lane"))) return;
          const element = scrollRef.current;
          if (!element) return;
          const rect = element.getBoundingClientRect();
          selectClip(null);
          beginDrag(
            {
              kind: "marquee",
              originX: event.clientX - rect.left + element.scrollLeft,
              originY: event.clientY - rect.top + element.scrollTop,
            },
            event,
          );
        }}
      >
        <NView tag="div" className="relative [overflow-x:clip]" style={{ width: HEADER_WIDTH + contentWidth }}>
          <Playhead
            scrollRef={scrollRef}
            height={HEAD_HEIGHT + tracksHeight}
            viewportLeft={viewport.left}
            viewportWidth={viewport.width}
            onGrab={(event) => beginDrag({ kind: "scrub" }, event)}
          />

          <NView tag="div" className="sticky left-0 top-0 z-50 h-0" style={{ width: HEADER_WIDTH }}>
            <NView tag="div"
              aria-hidden="true"
              style={{ width: HEADER_WIDTH, height: HEAD_HEIGHT }}
              className="absolute left-0 top-0 border-b border-r border-border bg-surface-secondary"
            />
          </NView>

          <NView tag="div" className="sticky top-0 z-30 flex">
            <NView tag="div"
              aria-hidden="true"
              style={{ width: HEADER_WIDTH, height: HEAD_HEIGHT }}
              className="shrink-0"
            />
            <TimeRuler
              width={contentWidth}
              pxPerSec={pxPerSec}
              viewportLeft={viewport.left}
              viewportWidth={viewport.width}
              onScrub={beginRulerScrub}
            />
          </NView>

          {tracks.map((track, index) => (
            <TrackRow
              key={track.id}
              track={track}
              index={index}
              clips={clipsByTrack.get(track.id) ?? NO_CLIPS}
              pxPerSec={pxPerSec}
              contentWidth={contentWidth}
              selectedIds={selectedIds}
              previews={previews}
              visibleRange={visibleRange}
              canRemove={(track.kind === "video" ? videoTrackCount : audioTrackCount) > 1}
              onUpdateTrack={handleUpdateTrack}
              onRemoveTrack={handleRemoveTrack}
              onSelectClip={handleSelectClip}
              onClipPointerDown={startMoveDrag}
              onTrimStart={handleTrimStart}
              onClipContextMenu={openClipMenu}
              onDropAsset={handleDropAsset}
            />
          ))}

          {clips.length === 0 && (
            <NView tag="div"
              className="pointer-events-none absolute z-10 flex items-center justify-center"
              style={{
                left: HEADER_WIDTH,
                top: HEAD_HEIGHT,
                width: Math.max(0, viewport.width - HEADER_WIDTH),
                height: tracksHeight,
              }}
            >
              <NText tag="p" className="rounded-lg border border-dashed border-separator px-4 py-3 text-xs text-muted">
                Drag media here from the panel on the left
              </NText>
            </NView>
          )}

          {marquee && (
            <NView tag="div"
              className="pointer-events-none absolute z-[25] rounded-sm border border-accent bg-accent/15"
              style={{
                left: marquee.left,
                top: marquee.top,
                width: marquee.width,
                height: marquee.height,
              }}
            />
          )}

          <NView tag="div"
            ref={snapGuideRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-[26] w-px bg-accent opacity-0"
            style={{ height: HEAD_HEIGHT + tracksHeight }}
          />
        </NView>
      </NView>

      {menu && (
        <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={() => setMenu(null)} />
      )}
    </NView>
  );
};

interface ToolbarProps {
  snapEnabled: boolean;
  rippleEnabled: boolean;
  toggleSnap: () => void;
  toggleRipple: () => void;
  hasSelection: boolean;
  canSelectAll: boolean;
  onSelectAll: () => void;
  /** The selection's shared fit, or null when it has none or they differ. */
  fit: MediaFit | null;
  /** False when nothing in the selection draws a frame, so fit means nothing. */
  canFit: boolean;
  onFitChange: (fit: MediaFit) => void;
  /** Text can be flipped too, so this is a wider set than `canFit`. */
  canFlip: boolean;
  /** Lit only when every clip the button would act on is already flipped. */
  flipH: boolean;
  flipV: boolean;
  onFlip: (axis: "h" | "v") => void;
  onSplit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onAddVideoTrack: () => void;
  onAddAudioTrack: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomFit: () => void;
}

const SplitButton = ({ onSplit }: { onSplit: () => void }) => {
  const canSplit = useEditor((state) =>
    canSplitAt(state),
  );
  return (
    <IconButton
      label={
        canSplit
          ? `Split at playhead (S)`
          : `Split at playhead (S) — nothing crosses it`
      }
      onClick={onSplit}
      disabled={!canSplit}
    >
      <Split className="h-4 w-4" />
    </IconButton>
  );
};

const TimelineToolbar = (props: ToolbarProps) => (
  <NView tag="div" className="flex shrink-0 items-center gap-1.5 border-b border-border bg-surface px-2 py-1.5">
    <IconButton label={`Select all (${MOD_LABEL}A)`} onClick={props.onSelectAll} disabled={!props.canSelectAll}>
      <SquareMousePointer className="h-4 w-4" />
    </IconButton>

    <NText tag="span" className="mx-0.5 h-4 w-px bg-separator" />

    <SegmentedControl<MediaFit>
      value={props.fit}
      options={FIT_OPTIONS}
      onChange={props.onFitChange}
      disabled={!props.canFit}
      className="w-24"
    />

    <NText tag="span" className="mx-0.5 h-4 w-px bg-separator" />

    <IconButton
      label="Flip horizontally"
      onClick={() => props.onFlip("h")}
      active={props.flipH}
      disabled={!props.canFlip}
    >
      <FlipHorizontal className="h-4 w-4" />
    </IconButton>
    <IconButton
      label="Flip vertically"
      onClick={() => props.onFlip("v")}
      active={props.flipV}
      disabled={!props.canFlip}
    >
      <FlipVertical className="h-4 w-4" />
    </IconButton>

    <NText tag="span" className="mx-0.5 h-4 w-px bg-separator" />

    <SplitButton onSplit={props.onSplit} />
    <IconButton
      label={`Duplicate (${MOD_LABEL}D)`}
      onClick={props.onDuplicate}
      disabled={!props.hasSelection}
    >
      <Copy className="h-4 w-4" />
    </IconButton>
    <IconButton label="Delete (Del)" onClick={props.onDelete} disabled={!props.hasSelection} danger>
      <Trash2 className="h-4 w-4" />
    </IconButton>

    <NText tag="span" className="mx-0.5 h-4 w-px bg-separator" />

    <IconButton label="Add video track" onClick={props.onAddVideoTrack}>
      <NText tag="span" className="relative">
        <Film className="h-4 w-4" />
        <Plus className="absolute -right-1 -top-1 h-2.5 w-2.5" />
      </NText>
    </IconButton>
    <IconButton label="Add audio track" onClick={props.onAddAudioTrack}>
      <NText tag="span" className="relative">
        <Music className="h-4 w-4" />
        <Plus className="absolute -right-1 -top-1 h-2.5 w-2.5" />
      </NText>
    </IconButton>

    <IconButton
      label={props.snapEnabled ? "Snapping on (Shift+S)" : "Snapping off (Shift+S)"}
      onClick={props.toggleSnap}
      active={props.snapEnabled}
    >
      <Magnet className="h-4 w-4" />
    </IconButton>
    <IconButton
      label={
        props.rippleEnabled ? "Ripple edit on — deletes close gaps (R)" : "Ripple edit off (R)"
      }
      onClick={props.toggleRipple}
      active={props.rippleEnabled}
    >
      <Link2 className="h-4 w-4" />
    </IconButton>

    <NView tag="div" className="ml-auto flex items-center gap-1">
      <EditorButton
        isOutline
        onClick={props.onZoomFit}
        title={"Zoom to fit (\\)"}
        className="h-7 px-2 text-[11px]"
      >
        Fit
      </EditorButton>
      <IconButton label="Zoom out (−)" onClick={props.onZoomOut}>
        <ZoomOut className="h-4 w-4" />
      </IconButton>
      <IconButton label="Zoom in (+)" onClick={props.onZoomIn}>
        <ZoomIn className="h-4 w-4" />
      </IconButton>
    </NView>
  </NView>
);

interface TrackRowProps {
  track: Track;
  index: number;
  clips: Clip[];
  pxPerSec: number;
  contentWidth: number;
  visibleRange: { startUs: number; endUs: number };
  canRemove: boolean;
  /** Indexed, so a row does not scan the selection once per clip it draws. */
  selectedIds: Set<string>;
  /** Per-asset poster frame and shape, for the clips' filmstrips. */
  previews: Map<string, ClipPreview>;
  onUpdateTrack: (trackId: string, patch: Partial<Track>) => void;
  onRemoveTrack: (trackId: string) => void;
  onSelectClip: (clip: Clip, additive: boolean) => void;
  onClipPointerDown: (clip: Clip, event: React.PointerEvent) => void;
  onTrimStart: (clip: Clip, event: React.PointerEvent, edge: TrimEdge) => void;
  onClipContextMenu: (clip: Clip, event: React.MouseEvent | React.KeyboardEvent) => void;
  onDropAsset: (assetId: string, trackId: string, clientX: number) => void;
}

const TrackRow = memo(
  ({
    track,
    index,
    clips,
    pxPerSec,
    contentWidth,
    selectedIds,
    previews,
    visibleRange,
    canRemove,
    onUpdateTrack,
    onRemoveTrack,
    onSelectClip,
    onClipPointerDown,
    onTrimStart,
    onClipContextMenu,
    onDropAsset,
  }: TrackRowProps) => {
    const trackClips = clips.filter(
      (clip) => clip.startUs < visibleRange.endUs && clipEndUs(clip) > visibleRange.startUs,
    );

    return (
      <NView tag="div" className="flex">
        <TrackHeader
          track={track}
          removeDisabledReason={track.locked || clips.some((clip) => clip.locked)
            ? "Unlock the track and its clips to delete it"
            : !canRemove ? "The last track of a kind cannot be deleted" : undefined}
          onUpdate={(patch) => onUpdateTrack(track.id, patch)}
          onRemove={() => onRemoveTrack(track.id)}
        />
        <NView tag="div"
          data-timeline-lane
          style={{ width: contentWidth, height: track.height }}
          className={cn(
            "relative border-b border-border",
            index % 2 === 0 ? "bg-surface-secondary" : "bg-surface-tertiary",
            track.locked && "opacity-60",
            track.hidden && "opacity-40",
          )}
          onDragOver={(event) => {
            if (!event.dataTransfer.types.includes(ASSET_MIME)) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = "copy";
          }}
          onDrop={(event) => {
            const assetId = event.dataTransfer.getData(ASSET_MIME);
            if (!assetId) return;
            event.preventDefault();
            onDropAsset(assetId, track.id, event.clientX);
          }}
        >
          {trackClips.map((clip) => (
            <ClipView
              key={clip.id}
              clip={clip}
              pxPerSec={pxPerSec}
              rowHeight={track.height}
              selected={selectedIds.has(clip.id)}
              trackLocked={track.locked}
              preview={(isMediaClip(clip) ? previews.get(clip.assetId) : null) ?? null}
              onSelect={onSelectClip}
              onMoveStart={onClipPointerDown}
              onTrimStart={onTrimStart}
              onContextMenu={onClipContextMenu}
            />
          ))}
        </NView>
      </NView>
    );
  },
);

TrackRow.displayName = "TrackRow";

const Playhead = ({
  scrollRef,
  height,
  viewportLeft,
  viewportWidth,
  onGrab,
}: {
  scrollRef: React.RefObject<HTMLDivElement | null>;
  height: number;
  viewportLeft: number;
  viewportWidth: number;
  /** Starts a scrub, so the head can be dragged as well as the ruler clicked. */
  onGrab: (event: React.PointerEvent) => void;
}) => {
  const playheadUs = useEditor((state) => state.playheadUs);
  const pxPerSec = useEditor((state) => state.pxPerSec);
  const isPlaying = useEditor((state) => state.isPlaying);
  const [hovered, setHovered] = useState(false);
  const left = HEADER_WIDTH + (playheadUs / US) * pxPerSec;
  const showHandle = left >= viewportLeft + HEADER_WIDTH;
  const emphasised = hovered && showHandle;

  useEffect(() => {
    if (!isPlaying) return;
    const element = scrollRef.current;
    if (!element) return;
    const visibleLeft = viewportLeft + HEADER_WIDTH;
    const visibleRight = viewportLeft + viewportWidth;
    if (left < visibleLeft || left > visibleRight - 80) {
      element.scrollLeft = Math.max(0, left - HEADER_WIDTH - viewportWidth / 3);
    }
  }, [left, isPlaying, scrollRef, viewportLeft, viewportWidth]);

  const moving: React.CSSProperties = {
    transform: `translateX(${left}px)`,
    willChange: "transform",
  };

  return (
    <>
      <NView tag="div"
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-0 z-[35] bg-accent transition-[width]",
          emphasised ? "w-0.5" : "w-px",
        )}
        style={{ height, ...moving }}
      />

      {showHandle && (
        <NView tag="div" className="pointer-events-none sticky top-0 z-[55] h-0">
          <NView tag="button"
            type="button"
            aria-label="Drag to move the playhead"
            onPointerDown={onGrab}
            onPointerEnter={() => setHovered(true)}
            onPointerLeave={() => setHovered(false)}
            style={moving}
            className="pointer-events-auto absolute -left-[11px] -top-1 flex h-6 w-6 cursor-grab touch-none items-start justify-center active:cursor-grabbing"
          >
            <NText tag="span"
              className={cn(
                "mt-1 h-3 w-2.5 rounded-b-sm bg-accent transition-transform",
                emphasised && "scale-125",
              )}
            />
          </NView>
        </NView>
      )}
    </>
  );
};
