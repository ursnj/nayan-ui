import { EDITOR_PANEL } from '../editorControls';
import { NImage, NInput, NLink, NText, NView } from 'nayan-ui/components';
import { useCallback, useRef, useState } from "react";
import { EditorButton, EditorConfirmAlert, EditorDialog, EditorInput, showToast } from "../editorControls";
import { DialogSize } from "../editorControls";
import {
  Download,
  FileDown,
  FilePlus2,
  FileUp,
  Keyboard,
  MoonStar,
  Redo2,
  RotateCcw,
  Settings,
  Sun,
  Undo2,
} from "../editorIcons";
import { seekTo } from "../../engine/playerInstance";
import { BUNDLE_EXTENSION, BundleError, readBundle, writeBundle } from "../../lib/projectBundle";
import { MOD_LABEL, useCommand } from "../../lib/shortcuts";
import { download } from "../../lib/utils";
import { generateThumbnail } from "../../media/library";
import { readEditorState, serialiseProject, useEditor } from "../../store/editor";
import { IconButton, NumberField, SelectField } from "../controls";

const RESOLUTIONS = [
  { value: "3840x2160", label: "4K — 3840 × 2160" },
  { value: "2560x1440", label: "1440p — 2560 × 1440" },
  { value: "1920x1080", label: "1080p — 1920 × 1080" },
  { value: "1280x720", label: "720p — 1280 × 720" },
  { value: "1080x1920", label: "Vertical — 1080 × 1920" },
  { value: "1080x1350", label: "Portrait 4:5 — 1080 × 1350" },
  { value: "1080x1080", label: "Square — 1080 × 1080" },
];

const FRAME_RATES = [
  { value: "23.976", label: "23.976 fps" },
  { value: "24", label: "24 fps" },
  { value: "25", label: "25 fps" },
  { value: "30", label: "30 fps" },
  { value: "50", label: "50 fps" },
  { value: "60", label: "60 fps" },
];

interface TopBarProps {
  theme: string;
  onToggleTheme: () => void;
  onExport: () => void;
  /** Opens the key map — the only visible affordance the keyboard has. */
  onShowShortcuts: () => void;
  /** Restores the editor panel sizes. */
  onResetPreferences: () => void;
}

export const TopBar = ({
  theme,
  onToggleTheme,
  onExport,
  onShowShortcuts,
  onResetPreferences,
}: TopBarProps) => {
  const project = useEditor((state) => state.project);
  const updateProject = useEditor((state) => state.updateProject);
  const updateAsset = useEditor((state) => state.updateAsset);
  const loadProject = useEditor((state) => state.loadProject);
  const resetProject = useEditor((state) => state.resetProject);
  const undo = useEditor((state) => state.undo);
  const redo = useEditor((state) => state.redo);
  const canUndo = useEditor((state) => state.past.length > 0);
  const canRedo = useEditor((state) => state.future.length > 0);
  const clipCount = useEditor((state) => state.clips.length);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const startNewProject = () => {
    if (clipCount === 0) {
      resetProject();
      seekTo(0);
      return;
    }
    setConfirmNew(true);
  };

  const [busy, setBusy] = useState<"save" | "open" | null>(null);

  const saveProject = useCallback(async () => {
    setBusy("save");
    try {
      const bundle = await writeBundle(serialiseProject(readEditorState()));
      download(bundle, `${project.name || "project"}.${BUNDLE_EXTENSION}`);
      showToast("The project and all its media are inside one file.", "Project saved");
    } catch (error) {
      showToast(
        error instanceof BundleError ? error.message : "The project could not be saved.",
        "Save failed",
      );
    } finally {
      setBusy(null);
    }
  }, [project.name]);

  useCommand(
    "save",
    useCallback(() => {
      if (busy === null) void saveProject();
    }, [busy, saveProject]),
  );
  useCommand(
    "open",
    useCallback(() => {
      if (busy === null) fileRef.current?.click();
    }, [busy]),
  );

  const openProject = async (file: File) => {
    setBusy("open");
    try {
      const { project: data, assets, missing } = await readBundle(file);
      loadProject(data, assets);
      seekTo(0);
      for (const asset of assets) {
        if (asset.thumbnail) continue;
        void generateThumbnail(asset.id).then(
          (thumbnail) => thumbnail && updateAsset(asset.id, { thumbnail }),
        );
      }
      if (missing.length > 0) {
        showToast(
          `Could not restore: ${missing.join(", ")}. Those clips will be empty.`,
          "Opened with missing media",
        );
      } else {
        showToast(
          `${assets.length} media file${assets.length === 1 ? "" : "s"} restored.`,
          "Project opened",
        );
      }
    } catch (error) {
      showToast(
        error instanceof BundleError
          ? error.message
          : "That file is not a Nayan Video Editor project.",
        "Could not open",
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <NView tag="header" className={`${EDITOR_PANEL} flex shrink-0 items-center gap-2 px-3 py-2`}>
      <NLink href="/" aria-label="Nayan Video Editor home" className="flex shrink-0 items-center gap-2">
        <NImage src="/logo.webp" alt="" width={24} height={24} className="h-6 w-6 object-contain" />
        <NText tag="span" className="hidden whitespace-nowrap text-sm font-semibold tracking-tight text-foreground xl:inline">
          Nayan Video Editor
        </NText>
      </NLink>

      <NText tag="span" className="mx-1 h-5 w-px shrink-0 bg-separator" />

      <NView tag="div" data-clarity-mask="true" className="w-56 min-w-24 shrink">
        <EditorInput
          value={project.name}
          onChange={(event) => updateProject({ name: event.target.value })}
          wrapperClassName="mb-0 w-full"
          inputClassName="h-8 py-0 text-sm"
          aria-label="Project name"
        />
      </NView>

      <NView tag="div" className="ml-2 flex shrink-0 items-center gap-0.5">
        <IconButton label="New project" onClick={startNewProject} disabled={busy !== null}>
          <FilePlus2 className="h-4 w-4" />
        </IconButton>
        <IconButton
          label={`Open project (${MOD_LABEL}O)`}
          onClick={() => fileRef.current?.click()}
          disabled={busy !== null}
        >
          <FileUp className="h-4 w-4" />
        </IconButton>
        <IconButton
          label={busy === "save" ? "Bundling media…" : `Save project (${MOD_LABEL}S)`}
          onClick={() => void saveProject()}
          disabled={busy !== null}
        >
          <FileDown className="h-4 w-4" />
        </IconButton>
        <NInput
          ref={fileRef}
          type="file"
          accept={`.${BUNDLE_EXTENSION},application/zip`}
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void openProject(file);
            event.target.value = "";
          }}
        />
      </NView>

      <NView tag="div" className="ml-auto flex shrink-0 items-center gap-1">
        <IconButton label={`Undo (${MOD_LABEL}Z)`} onClick={undo} disabled={!canUndo}>
          <Undo2 className="h-4 w-4" />
        </IconButton>
        <IconButton label={`Redo (${MOD_LABEL}⇧Z)`} onClick={redo} disabled={!canRedo}>
          <Redo2 className="h-4 w-4" />
        </IconButton>

        <NText tag="span" className="mx-1 h-5 w-px bg-separator" />

        <EditorButton
          isOutline
          onClick={() => setSettingsOpen(true)}
          aria-label="Project settings"
          className="h-7 whitespace-nowrap px-2 text-[11px]"
        >
          <Settings className="h-3.5 w-3.5 shrink-0" />
          <NText tag="span" className="hidden xl:inline">
            {project.width} × {project.height} · {project.fps}fps
          </NText>
        </EditorButton>

        <IconButton label="Keyboard shortcuts (?)" onClick={onShowShortcuts}>
          <Keyboard className="h-4 w-4" />
        </IconButton>

        <IconButton label={theme === "dark" ? "Light theme" : "Dark theme"} onClick={onToggleTheme}>
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
        </IconButton>

        <EditorButton
          onClick={onExport}
          disabled={clipCount === 0}
          title={`Export video (${MOD_LABEL}E)`}
          className="ml-1 h-8 px-3 text-xs"
        >
          <Download className="h-4 w-4 shrink-0" />
          Export
        </EditorButton>
      </NView>

      <EditorConfirmAlert
        isOpen={confirmNew}
        title="Start a new project?"
        message="This clears the timeline and resets the project settings. Your imported media stays in the Media panel, and Undo will bring the edit back — but nothing is saved automatically, so export or save the project first if you want to keep it."
        confirmText="Discard and start new"
        cancelText="Keep editing"
        onResult={(confirmed) => {
          if (confirmed) {
            resetProject();
            seekTo(0);
          }
        }}
        onClose={() => setConfirmNew(false)}
      />

      <EditorDialog
        isOpen={settingsOpen}
        title="Project settings"
        size={DialogSize.SM}
        onClose={() => setSettingsOpen(false)}
      >
        <NView tag="div" className="space-y-1">
          <SelectField
            label="Resolution"
            value={`${project.width}x${project.height}`}
            options={
              RESOLUTIONS.some((option) => option.value === `${project.width}x${project.height}`)
                ? RESOLUTIONS
                : [
                    {
                      value: `${project.width}x${project.height}`,
                      label: `Custom — ${project.width} × ${project.height}`,
                    },
                    ...RESOLUTIONS,
                  ]
            }
            onChange={(value) => {
              const [width, height] = value.split("x").map(Number);
              updateProject({ width, height });
            }}
          />
          <SelectField
            label="Frame rate"
            value={String(project.fps)}
            options={
              FRAME_RATES.some((option) => option.value === String(project.fps))
                ? FRAME_RATES
                : [{ value: String(project.fps), label: `${project.fps} fps` }, ...FRAME_RATES]
            }
            onChange={(value) => updateProject({ fps: Number(value) })}
          />
          <NView tag="div" className="grid grid-cols-2 gap-2">
            <NumberField
              label="Width"
              value={project.width}
              min={16}
              max={7680}
              step={2}
              onChange={(width) => updateProject({ width: Math.round(width / 2) * 2 })}
            />
            <NumberField
              label="Height"
              value={project.height}
              min={16}
              max={4320}
              step={2}
              onChange={(height) => updateProject({ height: Math.round(height / 2) * 2 })}
            />
          </NView>
          <NText tag="p" className="pt-1 text-[11px] text-muted">
            Background is set in the Background panel, on the left.
          </NText>

          <NView tag="div" className="mt-3 border-t border-border pt-3">
            <NText tag="p" className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
              Editor
            </NText>
            <NText tag="p" className="mb-2 text-[11px] leading-relaxed text-muted">
              Panel sizes are saved in this browser. The theme button follows the Nayan UI website preference.
            </NText>
            <EditorButton isOutline onClick={onResetPreferences} className="h-7 px-2 text-[11px]">
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              Reset layout
            </EditorButton>
          </NView>
        </NView>
      </EditorDialog>
    </NView>
  );
};
