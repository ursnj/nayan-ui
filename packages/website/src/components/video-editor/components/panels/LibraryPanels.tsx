import { NPress, NImage, NView, NText } from 'nayan-ui/components';
import { EditorButton } from "../editorControls";
import { cn } from "@/design/classNames";
import { Sparkles } from "../editorIcons";
import { TRANSITION_PREVIEW_GRADIENT } from "../../engine/transitions";
import { TEXT_PRESETS } from "../../lib/factories";
import { isClipLocked, primarySelectedClip, useEditor } from "../../store/editor";
import { BACKGROUND_LABELS, COLOR_PRESETS, GRADIENT_PRESETS, TRANSITION_LABELS } from "../../types";
import type { Background, BackgroundKind, TransitionKind } from "../../types";
import { ColorField, EmptyState, SliderField } from "../controls";

const BACKGROUND_KINDS = Object.keys(BACKGROUND_LABELS) as BackgroundKind[];

export const BackgroundPanel = () => {
  const background = useEditor((state) => state.project.background);
  const assets = useEditor((state) => state.assets);
  const updateProject = useEditor((state) => state.updateProject);

  const set = (changes: Partial<Background>) =>
    updateProject({ background: { ...background, ...changes } });

  const images = assets.filter((asset) => asset.kind === "image");
  const gradient = background.kind === "linear-gradient" || background.kind === "radial-gradient";

  return (
    <NView tag="div" className="min-h-0 flex-1 overflow-y-auto p-3">
      <NText tag="p" className="mb-2 text-[11px] text-muted">
        Fills the frame behind every clip — most visible where your footage does not match the
        output shape.
      </NText>

      <NView tag="div" className="mb-3 grid grid-cols-3 gap-1.5">
        {BACKGROUND_KINDS.map((kind) => (
          <NPress
            key={kind}
            type="button"
            onPress={() => set({ kind })}
            aria-pressed={background.kind === kind}
            title={BACKGROUND_LABELS[kind]}
            className={cn(
              "block truncate rounded-md border px-1.5 py-1.5 text-center text-[10px] transition-colors",
              background.kind === kind
                ? "border-accent bg-accent/10 text-accent"
                : "border-border text-muted hover:border-separator hover:text-foreground",
            )}
          >
            {BACKGROUND_LABELS[kind]}
          </NPress>
        ))}
      </NView>

      {background.kind === "solid" && (
        <ColorField label="Colour" value={background.color} onChange={(color) => set({ color })} />
      )}

      {gradient && (
        <>
          <NView tag="div" className="mb-2 grid grid-cols-4 gap-1.5">
            {GRADIENT_PRESETS.map((preset) => (
              <NPress
                key={preset.name}
                type="button"
                title={preset.name}
                aria-label={`${preset.name} gradient`}
                onPress={() => set({ from: preset.from, to: preset.to, angle: preset.angle })}
                className={cn(
                  "h-9 rounded-md border transition-colors",
                  background.from === preset.from && background.to === preset.to
                    ? "border-accent"
                    : "border-border hover:border-separator",
                )}
                style={{
                  background: `linear-gradient(${preset.angle}deg, ${preset.from}, ${preset.to})`,
                }}
              />
            ))}
          </NView>
          <NView tag="div" className="grid grid-cols-2 gap-2">
            <ColorField label="From" value={background.from} onChange={(from) => set({ from })} />
            <ColorField label="To" value={background.to} onChange={(to) => set({ to })} />
          </NView>
          {background.kind === "linear-gradient" && (
            <SliderField
              label="Angle"
              value={background.angle}
              min={0}
              max={360}
              format={(value) => `${value}°`}
              onChange={(angle) => set({ angle })}
              resetTo={135}
            />
          )}
        </>
      )}

      {background.kind === "image" &&
        (images.length === 0 ? (
          <NText tag="p" className="rounded-md border border-dashed border-border px-3 py-4 text-center text-[11px] text-muted">
            Import an image in the Media panel to use it here.
          </NText>
        ) : (
          <NView tag="div" className="mb-2 grid grid-cols-3 gap-1.5">
            {images.map((asset) => (
              <NPress
                key={asset.id}
                type="button"
                title={asset.name}
                onPress={() => set({ assetId: asset.id })}
                aria-pressed={background.assetId === asset.id}
                className={cn(
                  "block aspect-video overflow-hidden rounded-md border bg-surface-secondary transition-colors",
                  background.assetId === asset.id
                    ? "border-accent"
                    : "border-border hover:border-separator",
                )}
              >
                {asset.thumbnail ? (
                  <NImage
                    src={asset.thumbnail}
                    alt={asset.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <NText tag="span" className="flex h-full items-center justify-center text-[9px] text-muted">
                    {asset.name}
                  </NText>
                )}
              </NPress>
            ))}
          </NView>
        ))}

      {background.kind === "blur" && (
        <NText tag="p" className="mb-2 text-[11px] text-muted">
          Uses the frontmost clip at the playhead, scaled to fill and defocused.
        </NText>
      )}

      {(background.kind === "blur" || background.kind === "image") && (
        <>
          <SliderField
            label="Blur"
            value={background.blur}
            min={0}
            max={120}
            format={(value) => `${value}px`}
            onChange={(blur) => set({ blur })}
            resetTo={48}
          />
          <SliderField
            label="Zoom"
            value={Math.round(background.scale * 100)}
            min={100}
            max={200}
            format={(value) => `${value}%`}
            onChange={(value) => set({ scale: value / 100 })}
            resetTo={115}
          />
          <SliderField
            label="Dim"
            value={Math.round(background.dim * 100)}
            min={0}
            max={100}
            format={(value) => (value === 0 ? "Off" : `${value}%`)}
            onChange={(value) => set({ dim: value / 100 })}
            resetTo={25}
          />
          <ColorField
            label="Dim colour"
            value={background.color}
            onChange={(color) => set({ color })}
          />
        </>
      )}
    </NView>
  );
};

export const TextPanel = () => {
  const addTextClip = useEditor((state) => state.addTextClip);

  return (
    <NView tag="div" className="min-h-0 flex-1 overflow-y-auto p-3">
      <NText tag="p" className="mb-2 text-[11px] text-muted">
        Click a style to drop it on the timeline at the playhead.
      </NText>
      <NView tag="div" className="grid grid-cols-2 gap-2">
        {TEXT_PRESETS.map((preset) => (
          <NPress
            key={preset.name}
            type="button"
            onPress={() => addTextClip(preset.preset)}
            className="group flex aspect-video flex-col items-center justify-center gap-1 rounded-lg border border-border bg-surface-secondary transition-all hover:border-accent hover:shadow-sm hover:shadow-accent/10"
          >
            <NText tag="span"
              className="text-foreground transition-transform group-hover:scale-110"
              style={{
                fontWeight: preset.preset.fontWeight ?? 700,
                fontFamily: preset.preset.fontFamily,
                color: preset.preset.textColor,
                WebkitTextStroke: preset.preset.strokeWidth
                  ? `1px ${preset.preset.strokeColor}`
                  : undefined,
                background:
                  preset.preset.backgroundColor !== "transparent"
                    ? preset.preset.backgroundColor
                    : undefined,
                padding: preset.preset.backgroundColor !== "transparent" ? "2px 8px" : undefined,
                borderRadius: 4,
              }}
            >
              Aa
            </NText>
            <NText tag="span" className="text-[10px] text-muted">{preset.name}</NText>
          </NPress>
        ))}
      </NView>
    </NView>
  );
};

export const TransitionsPanel = () => {
  const target = useEditor(primarySelectedClip);
  const setTransition = useEditor((state) => state.setTransition);
  const canApply = useEditor((state) => Boolean(target && target.kind !== "audio" && !isClipLocked(target, state.tracks)));

  return (
    <NView tag="div" className="min-h-0 flex-1 overflow-y-auto p-3">
      {target && canApply ? (
        <NText tag="p" className="mb-2 text-[11px] text-muted">
          Applies to the start of <NText tag="span" className="text-foreground">{target.name}</NText>, blending
          from the clip before it.
        </NText>
      ) : (
        <NText tag="p" className="mb-2 text-[11px] text-muted">
          Select an unlocked video, image or text clip to add a transition.
        </NText>
      )}

      <NView tag="div" className="grid grid-cols-2 gap-2">
        {(Object.keys(TRANSITION_LABELS) as TransitionKind[]).map((kind) => {
          const active = target?.transitionIn?.kind === kind;
          return (
            <NPress
              key={kind}
              type="button"
              disabled={!canApply}
              onPress={() => target && setTransition(target.id, kind, 500_000)}
              aria-pressed={active}
              className={cn(
                "block overflow-hidden rounded-lg border text-center transition-all disabled:opacity-50 hover:shadow-sm hover:shadow-accent/10",
                active ? "border-accent ring-1 ring-accent" : "border-border hover:border-accent",
              )}
            >
              <NText tag="span"
                className="block h-10 w-full"
                style={{ background: TRANSITION_PREVIEW_GRADIENT[kind] }}
                aria-hidden
              />
              <NText tag="span"
                title={TRANSITION_LABELS[kind]}
                className="block truncate px-1.5 py-1 text-[10px] text-foreground"
              >
                {TRANSITION_LABELS[kind]}
              </NText>
            </NPress>
          );
        })}
      </NView>

      {canApply && target?.transitionIn && (
        <EditorButton
          isOutline
          onClick={() => setTransition(target.id, null)}
          className="mt-3 w-full text-[11px] text-muted hover:border-danger hover:text-danger"
        >
          Remove transition
        </EditorButton>
      )}
    </NView>
  );
};

export const EffectsPanel = () => {
  const selectedClipIds = useEditor((state) => state.selectedClipIds);
  const clips = useEditor((state) => state.clips);
  const updateSelectedClips = useEditor((state) => state.updateSelectedClips);

  const tracks = useEditor((state) => state.tracks);
  const selected = clips.filter((clip) =>
    clip.kind !== "audio" && selectedClipIds.includes(clip.id) && !isClipLocked(clip, tracks),
  );

  if (selected.length === 0) {
    return (
      <EmptyState
        icon={<Sparkles className="h-8 w-8" />}
        title="No clip selected"
        hint="Select an unlocked video, image or text clip to apply a look."
      />
    );
  }

  return (
    <NView tag="div" className="min-h-0 flex-1 overflow-y-auto p-3">
      <NText tag="p" className="mb-2 text-[11px] text-muted">
        Applying to {selected.length} clip{selected.length > 1 ? "s" : ""}. Fine-tune in the Colour
        section of the inspector.
      </NText>
      <NView tag="div" className="grid grid-cols-3 gap-2">
        {COLOR_PRESETS.map((preset) => {
          const none = preset.name === "None";
          return (
            <NPress
              key={preset.name}
              type="button"
              onPress={() =>
                updateSelectedClips({
                  colorAdjust: { ...preset.color },
                  filter: none ? null : { name: preset.name, intensity: 1 },
                })
              }
              title={preset.name}
              className="group block overflow-hidden rounded-lg border border-border text-center transition-all hover:border-accent hover:shadow-sm hover:shadow-accent/10"
            >
              <NText tag="span"
                className="block h-12 w-full"
                style={{
                  background: `linear-gradient(135deg, ${preset.swatch[0]}, ${preset.swatch[1]})`,
                }}
                aria-hidden
              />
              <NText tag="span" className="block truncate px-1.5 py-1 text-[10px] text-foreground">
                {preset.name}
              </NText>
            </NPress>
          );
        })}
      </NView>
    </NView>
  );
};
