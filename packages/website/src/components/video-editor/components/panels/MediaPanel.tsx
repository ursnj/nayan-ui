import { NButtonGroup, NImage, NInput, NLoading, NSearchField, NText, NView } from 'nayan-ui/components';
import { useCallback, useMemo, useRef, useState } from "react";
import { EditorButton, showToast } from "../editorControls";
import { Film, Image as ImageIcon, Music, Plus, Trash2, Upload } from "../editorIcons";
import { formatBytes, formatDuration } from "../../lib/utils";
import {
  MEDIA_ACCEPT,
  UnsupportedMediaError,
  generateThumbnail,
  loadAsset,
} from "../../media/library";
import { isClipLocked, useEditor } from "../../store/editor";
import { isMediaClip } from "../../types";
import type { MediaAsset } from "../../types";
import { EmptyState, IconButton } from "../controls";

const KIND_ICON = { video: Film, audio: Music, image: ImageIcon } as const;
type Filter = "all" | "video" | "audio" | "image";

export const MediaPanel = () => {
  const assets = useEditor((state) => state.assets);
  const addAsset = useEditor((state) => state.addAsset);
  const updateAsset = useEditor((state) => state.updateAsset);
  const removeAsset = useEditor((state) => state.removeAsset);
  const addClipFromAsset = useEditor((state) => state.addClipFromAsset);

  const inputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const importFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = [...files];
      if (list.length === 0) return;
      setImporting((count) => count + list.length);

      for (const file of list) {
        try {
          const asset = await loadAsset(file);
          addAsset(asset);
          // Poster frames are generated after import so a big drop stays responsive.
          if (!asset.thumbnail) {
            void generateThumbnail(asset.id).then(
              (thumbnail) => thumbnail && updateAsset(asset.id, { thumbnail }),
            );
          }
        } catch (error) {
          const message =
            error instanceof UnsupportedMediaError
              ? error.message
              : `Could not import ${file.name}`;
          showToast(message, "Import failed");
        } finally {
          setImporting((count) => count - 1);
        }
      }
    },
    [addAsset, updateAsset],
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return assets.filter((asset) => {
      if (filter !== "all" && asset.kind !== filter) return false;
      return !needle || asset.name.toLowerCase().includes(needle);
    });
  }, [assets, filter, query]);

  return (
    <NView tag="div"
      className="flex h-full flex-col"
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node)) return;
        setDragging(false);
      }}
      onDrop={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setDragging(false);
        void importFiles(event.dataTransfer.files);
      }}
    >
      <NView tag="div" className="flex items-center gap-1.5 px-3 pb-2 pt-3">
        <NSearchField
          type="search"
          value={query}
          onValueChange={setQuery}
          placeholder="Search media"
          className="h-9 min-w-0 flex-1 rounded-lg border border-default bg-field-background px-3 text-sm text-field-foreground placeholder:text-muted focus-visible:outline-2 focus-visible:outline-focus"
          aria-label="Search media"
        />
        <IconButton label="Import files" onClick={() => inputRef.current?.click()}>
          <Upload className="h-4 w-4" />
        </IconButton>
      </NView>

      <NView tag="div" className="px-3 pb-2">
        <NButtonGroup<Filter>
          items={["all", "video", "audio", "image"]}
          selected={filter}
          size="sm"
          onChange={setFilter}
          buttonClassName="px-0! py-1! capitalize"
          ariaLabel="Filter media by kind"
        />
      </NView>

      <NInput
        ref={inputRef}
        type="file"
        multiple
        accept={MEDIA_ACCEPT}
        hidden
        onChange={(event) => {
          if (event.target.files) void importFiles(event.target.files);
          event.target.value = "";
        }}
      />

      {importing > 0 && (
        <NView tag="div" className="flex items-center gap-1 px-3 pb-2 text-[11px] text-muted">
          <NLoading fill={false} size="small" className="p-0" />
          Importing {importing} file{importing > 1 ? "s" : ""}…
        </NView>
      )}

      <NView tag="div" className="relative min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {visible.length === 0 && importing === 0 ? (
          <EmptyState
            icon={<Film className="h-8 w-8" />}
            title={assets.length === 0 ? "No media yet" : "Nothing matches"}
            hint={
              assets.length === 0
                ? "Drop files here, or use the upload button above."
                : "Try a different search or filter."
            }
          />
        ) : (
          <NView tag="ul" className="grid grid-cols-2 gap-2">
            {visible.map((asset) => (
              <AssetCard
                key={asset.id}
                asset={asset}
                onAdd={() => addClipFromAsset(asset.id)}
                onRemove={() => removeAsset(asset.id)}
              />
            ))}
          </NView>
        )}

        {dragging && (
          <NView tag="div" className="pointer-events-none absolute inset-2 flex items-center justify-center rounded-lg border-2 border-dashed border-accent bg-accent/10">
            <NText tag="p" className="text-xs font-medium text-accent">Drop to import</NText>
          </NView>
        )}
      </NView>
    </NView>
  );
};

const AssetCard = ({
  asset,
  onAdd,
  onRemove,
}: {
  asset: MediaAsset;
  onAdd: () => void;
  onRemove: () => void;
}) => {
  const Icon = KIND_ICON[asset.kind];
  const canRemove = useEditor((state) => !state.clips.some(
    (clip) => isMediaClip(clip) && clip.assetId === asset.id && isClipLocked(clip, state.tracks),
  ));

  return (
    <NView tag="li">
      <NView tag="div"
        role="button"
        tabIndex={0}
        draggable
        onDragStart={(event) => {
          // The timeline reads this to drop the clip at the pointer position.
          event.dataTransfer.setData("application/x-nayan-asset", asset.id);
          event.dataTransfer.effectAllowed = "copy";
        }}
        onDoubleClick={(event) => {
          if (!(event.target instanceof Element) || !event.target.closest("button")) onAdd();
        }}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
          event.preventDefault();
          onAdd();
        }}
        title={asset.name}
        data-clarity-mask="true"
        className="group relative cursor-grab overflow-hidden rounded-lg border border-border bg-surface-secondary transition-all hover:border-accent hover:shadow-sm hover:shadow-accent/10 active:cursor-grabbing"
      >
        <NView tag="div" className="checkerboard [background-image:linear-gradient(45deg,_hsl(0_0%_50%_/_0.18)_25%,_transparent_25%),_linear-gradient(-45deg,_hsl(0_0%_50%_/_0.18)_25%,_transparent_25%),_linear-gradient(45deg,_transparent_75%,_hsl(0_0%_50%_/_0.18)_75%),_linear-gradient(-45deg,_transparent_75%,_hsl(0_0%_50%_/_0.18)_75%)] [background-size:16px_16px] [background-position:0_0,_0_8px,_8px_-8px,_-8px_0] relative aspect-video w-full overflow-hidden bg-surface-tertiary">
          {asset.thumbnail ? (
            <NImage
              src={asset.thumbnail}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <NView tag="div" className="flex h-full w-full items-center justify-center">
              <Icon className="h-5 w-5 text-muted" />
            </NView>
          )}

          <NText tag="span" className="absolute bottom-1 right-1 rounded bg-black/70 px-1 py-0.5 font-mono text-[9px] text-white">
            {formatDuration(asset.durationUs)}
          </NText>

          <NView tag="div" className="absolute inset-0 flex items-center justify-center gap-1 bg-black/55 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
            <EditorButton
              onClick={onAdd}
              aria-label={`Add ${asset.name} to timeline`}
              className="h-8 w-8 px-0 py-0 [&_svg]:shrink-0"
            >
              <Plus className="h-4 w-4" />
            </EditorButton>
            <EditorButton
              isOutline
              onClick={onRemove}
              disabled={!canRemove}
              title={canRemove ? undefined : "This media is used by a locked clip or track"}
              aria-label={`Remove ${asset.name}`}
              className="h-8 w-8 border-white/40 px-0 py-0 text-white [&_svg]:shrink-0"
            >
              <Trash2 className="h-4 w-4" />
            </EditorButton>
          </NView>
        </NView>

        <NView tag="div" className="px-1.5 py-1">
          <NText tag="p" className="truncate text-[11px] font-medium text-foreground">{asset.name}</NText>
          <NText tag="p" className="truncate text-[10px] text-muted">
            {asset.kind === "audio" ? "Audio" : `${asset.width}×${asset.height}`} ·{" "}
            {formatBytes(asset.size)}
          </NText>
        </NView>
      </NView>
    </NView>
  );
};
