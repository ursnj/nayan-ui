import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { markdownPreviewTags } from '@/services/Tags';
import { MarkdownPreviewContent } from './TextToolsContent';
import MarkdownPreview from './MarkdownPreview';

const MarkdownPreviewPage = () => {
  return (
    <Sidebar title="Markdown Preview">
      <MarkdownPreview />

      <MarkdownPreviewContent />

      <ToolGuide slug="markdown-preview" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={markdownPreviewTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default MarkdownPreviewPage;
