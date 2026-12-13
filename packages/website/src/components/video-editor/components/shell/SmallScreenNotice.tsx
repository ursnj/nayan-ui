import { NAlert, NImage, NView, NText } from 'nayan-ui/components';
import { type ReactNode, useEffect, useState } from "react";
import { Monitor } from "../editorIcons";
import { MIN_APP_WIDTH } from "../../lib/viewport";

/** Shown in place of the editor when the window is too narrow for it. */
export const SmallScreenNotice = ({ topics }: { topics: ReactNode }) => {
  const [width, setWidth] = useState(() => (typeof window === "undefined" ? 0 : window.innerWidth));

  useEffect(() => {
    const update = () => setWidth(window.innerWidth);
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return (
    <NView tag="div" className="flex min-h-dvh items-center justify-center bg-background p-6">
      <NView tag="div" className="w-full max-w-md text-center">
        <NView tag="div" className="mb-5 flex items-center justify-center gap-2">
          <NImage src="/logo.webp" alt="" width={24} height={24} className="h-6 w-6 object-contain" />
          <NText tag="span" className="text-lg font-semibold tracking-tight text-foreground">
            Nayan Video Editor
          </NText>
        </NView>

        <NView tag="div" className="mb-5 flex justify-center">
          <NView tag="div" className="rounded-2xl border border-border bg-surface-secondary p-5">
            <Monitor className="h-10 w-10 text-muted" />
          </NView>
        </NView>

        <NAlert
          type="warning"
          title="This screen is too narrow"
          message={`Nayan Video Editor needs a window at least ${MIN_APP_WIDTH}px wide. Yours is currently ${width}px. Please open it on a laptop or desktop — or widen this window — to carry on.`}
          className="text-left"
        />

        <NText tag="p" className="mt-4 text-xs leading-relaxed text-muted">
          Keep this tab open and make the window wider to resume your edit.
        </NText>
        <NView tag="details" className="mt-5 text-left">
          <NText tag="summary" className="cursor-pointer text-sm font-semibold text-foreground">Video editing topics</NText>
          <NView tag="div" className="mt-3">{topics}</NView>
        </NView>
      </NView>
    </NView>
  );
};
