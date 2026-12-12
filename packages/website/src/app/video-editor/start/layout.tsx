import { NView } from 'nayan-ui/components';

/** The fullscreen editor provides its own toolbar, panels and timeline. */
export default function VideoEditorStartLayout({ children }: { children: React.ReactNode }) {
  return <NView tag="div" className="fullscreen-workspace video-editor-workspace">{children}</NView>;
}
