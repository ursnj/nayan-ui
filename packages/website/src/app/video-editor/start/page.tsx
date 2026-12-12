import TagsList from '@/components/helpers/TagsList';
import Workspace from '@/components/video-editor/Workspace';
import { tagsForReference } from '@/services/ui/reference-tags';

export default function VideoEditorStartPage() {
  return <Workspace topics={<TagsList tags={tagsForReference('/video-editor/start')} />} />;
}
