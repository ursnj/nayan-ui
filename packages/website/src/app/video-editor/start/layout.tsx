import { NView } from 'nayan-ui/components';
import { VIDEO_EDITOR_NAME, buildPageMetadata, platformPageTitle } from "@/services/seo";

// The page is a client component, so its metadata lives here.
export const metadata = buildPageMetadata({
  title: platformPageTitle(VIDEO_EDITOR_NAME, "the Web"),
  description:
    "Edit video free in your browser. Multi-track timeline, green screen, colour grading, transitions and titles. Nothing is uploaded — no account, no watermark.",
  path: "/video-editor/start",
  ogType: "website",
});

/** The fullscreen editor provides its own toolbar, panels and timeline. */
export default function VideoEditorStartLayout({ children }: { children: React.ReactNode }) {
  return <NView tag="div" className="fullscreen-workspace video-editor-workspace">{children}</NView>;
}
