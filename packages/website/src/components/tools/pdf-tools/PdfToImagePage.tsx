import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { pdfToImageTags } from '@/services/Tags';
import { PdfToImageContent } from './PdfToolsContent';
import PdfToImage from './PdfToImage';

const PdfToImagePage = () => {
  return (
    <Sidebar title="PDF to Image">
      <PdfToImage />

      <PdfToImageContent />

      <ToolGuide slug="pdf-to-image" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={pdfToImageTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default PdfToImagePage;
