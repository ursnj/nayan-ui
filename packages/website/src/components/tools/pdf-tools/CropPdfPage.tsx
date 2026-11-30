import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { cropPdfTags } from '@/services/Tags';
import { CropPdfContent } from './PdfToolsContent';
import CropPdf from './CropPdf';

const CropPdfPage = () => {
  return (
    <Sidebar title="Crop PDF">
      <CropPdf />

      <CropPdfContent />

      <ToolGuide slug="crop-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={cropPdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default CropPdfPage;
