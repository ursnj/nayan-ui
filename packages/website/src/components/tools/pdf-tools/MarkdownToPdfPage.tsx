import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { markdownToPdfTags } from '@/services/Tags';
import { MarkdownToPdfContent } from './PdfToolsContent';
import MarkdownToPdf from './MarkdownToPdf';

const MarkdownToPdfPage = () => {
  return (
    <Sidebar title="Markdown to PDF">
      <MarkdownToPdf />

      <MarkdownToPdfContent />

      <ToolGuide slug="markdown-to-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={markdownToPdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default MarkdownToPdfPage;
