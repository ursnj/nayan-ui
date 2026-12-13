import { NToastHost, NView, useNTheme } from 'nayan-ui/components';
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { createStorage, useStorage } from "nayan-ui/storage";
import { showToast } from "./components/editorControls";
import { ExportDialog } from "./components/ExportDialog";
import { Inspector } from "./components/inspector/Inspector";
import { LeftRail } from "./components/panels/LeftRail";
import { PreviewPanel } from "./components/preview/PreviewPanel";
import { LeaveGuard } from "./components/shell/LeaveGuard";
import { ShortcutsDialog } from "./components/shell/ShortcutsDialog";
import { SmallScreenNotice } from "./components/shell/SmallScreenNotice";
import { SplitPane } from "./components/shell/SplitPane";
import { TopBar } from "./components/shell/TopBar";
import { Timeline } from "./components/timeline/Timeline";
import { useCommand, useShortcuts } from "./lib/shortcuts";
import { useHasRoom } from "./lib/viewport";
import { readEditorState } from "./store/editor";

const hasWebCodecs =
  typeof window !== "undefined" && "VideoEncoder" in window && "VideoDecoder" in window;

const DEFAULT_LIBRARY_WIDTH = 360;
const DEFAULT_INSPECTOR_WIDTH = 300;
const DEFAULT_TIMELINE_HEIGHT = 240;

const LIBRARY_MIN = 220;
const INSPECTOR_MIN = 240;
const MIN_PREVIEW_WIDTH = 320;
const MIN_STAGE_HEIGHT = 220;
/** Matches the divider in SplitPane. */
const SPLIT_GUTTER = 8;

const editorStorage = createStorage({ id: "nayan-video-editor" });

function usePanelSize(key: string, fallback: number) {
  const entry = useStorage(key, fallback, editorStorage);
  useEffect(() => {
    if (editorStorage.contains(key)) return;
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return;
      const value: unknown = JSON.parse(raw);
      if (typeof value === "number" && Number.isFinite(value)) editorStorage.set(key, value);
    } catch {
      // An unreadable preference falls back to the default panel size.
    }
  }, [key]);
  return entry;
}

export default function App({ topics }: { topics: ReactNode }) {
  const { resolvedTheme: theme, toggleTheme } = useNTheme();

  const [exportOpen, setExportOpen] = useState(false);

  const [libraryWidth, setLibraryWidth] = usePanelSize(
    "EDITOR_LIBRARY_W",
    DEFAULT_LIBRARY_WIDTH,
  );
  const [inspectorWidth, setInspectorWidth] = usePanelSize(
    "EDITOR_INSPECTOR_W",
    DEFAULT_INSPECTOR_WIDTH,
  );
  const [timelineHeight, setTimelineHeight] = usePanelSize(
    "EDITOR_TIMELINE_H",
    DEFAULT_TIMELINE_HEIGHT,
  );
  const hasRoom = useHasRoom();
  const [helpOpen, setHelpOpen] = useState(false);

  useShortcuts(hasRoom);
  useCommand(
    "export",
    useCallback(() => {
      if (readEditorState().clips.length > 0) setExportOpen(true);
    }, []),
  );
  useCommand(
    "help",
    useCallback(() => setHelpOpen((open) => !open), []),
  );

  const resetPreferences = useCallback(() => {
    setLibraryWidth(DEFAULT_LIBRARY_WIDTH);
    setInspectorWidth(DEFAULT_INSPECTOR_WIDTH);
    setTimelineHeight(DEFAULT_TIMELINE_HEIGHT);
    showToast("Panels are back to their default sizes.", "Layout reset");
  }, [setInspectorWidth, setLibraryWidth, setTimelineHeight]);

  useEffect(() => {
    if (!hasWebCodecs) {
      showToast(
        "This browser has no WebCodecs support. Try a recent Chrome, Edge or Safari.",
        "Unsupported browser",
      );
    }
  }, []);

  return (
    <NView tag="div" className="h-full">
      {hasRoom ? (
        <NView tag="div" className="flex h-dvh flex-col gap-2 overflow-hidden bg-background p-2">
          <TopBar
            theme={theme}
            onToggleTheme={toggleTheme}
            onExport={() => setExportOpen(true)}
            onShowShortcuts={() => setHelpOpen(true)}
            onResetPreferences={resetPreferences}
          />

          <SplitPane
            direction="vertical"
            anchor="end"
            size={timelineHeight ?? 300}
            min={160}
            max={620}
            minOther={MIN_STAGE_HEIGHT}
            onResize={setTimelineHeight}
            className="flex-1"
          >
            <SplitPane
              direction="horizontal"
              size={libraryWidth ?? 320}
              min={LIBRARY_MIN}
              max={520}
              // The library must leave room for both panes to its right.
              minOther={INSPECTOR_MIN + SPLIT_GUTTER + MIN_PREVIEW_WIDTH}
              onResize={setLibraryWidth}
              className="h-full"
            >
              <LeftRail />
              <SplitPane
                direction="horizontal"
                anchor="end"
                size={inspectorWidth ?? 300}
                min={INSPECTOR_MIN}
                max={480}
                minOther={MIN_PREVIEW_WIDTH}
                onResize={setInspectorWidth}
                className="h-full"
              >
                <PreviewPanel />
                <Inspector />
              </SplitPane>
            </SplitPane>

            <Timeline />
          </SplitPane>
        </NView>
      ) : (
        <SmallScreenNotice topics={topics} />
      )}

      <ExportDialog isOpen={exportOpen} onClose={() => setExportOpen(false)} />
      <ShortcutsDialog isOpen={helpOpen} onClose={() => setHelpOpen(false)} topics={topics} />
      <NView tag="div" className="[&>[role=status]]:left-1/2! [&>[role=status]]:right-auto! [&>[role=status]]:w-[min(20rem,calc(100vw-2rem))] [&>[role=status]]:-translate-x-1/2">
        <NToastHost top={108} maxWidth={320} />
      </NView>
      <LeaveGuard />
    </NView>
  );
}
