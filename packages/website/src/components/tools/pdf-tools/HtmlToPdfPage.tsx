import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { htmlToPdfTags } from '@/services/Tags';
import { HtmlToPdfContent } from './PdfToolsContent';
import HtmlToPdf from './HtmlToPdf';

const HtmlToPdfPage = () => {
  return (
    <Sidebar title="HTML to PDF">
      <HtmlToPdf />

      <HtmlToPdfContent />

      <ToolGuide slug="html-to-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={htmlToPdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default HtmlToPdfPage;
