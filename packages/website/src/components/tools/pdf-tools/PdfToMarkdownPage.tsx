import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { pdfToMarkdownTags } from '@/services/Tags';
import { PdfToMarkdownContent } from './PdfToolsContent';
import PdfToMarkdown from './PdfToMarkdown';

const PdfToMarkdownPage = () => {
  return (
    <Sidebar title="PDF to Markdown">
      <PdfToMarkdown />

      <PdfToMarkdownContent />

      <ToolGuide slug="pdf-to-markdown" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={pdfToMarkdownTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default PdfToMarkdownPage;
