import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { pdfToTextTags } from '@/services/Tags';
import { PdfToTextContent } from './PdfToolsContent';
import PdfToText from './PdfToText';

const PdfToTextPage = () => {
  return (
    <Sidebar title="PDF to Text">
      <PdfToText />

      <PdfToTextContent />

      <ToolGuide slug="pdf-to-text" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={pdfToTextTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default PdfToTextPage;
