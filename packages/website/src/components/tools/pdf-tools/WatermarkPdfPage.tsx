import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { watermarkPdfTags } from '@/services/Tags';
import { WatermarkPdfContent } from './PdfToolsContent';
import WatermarkPdf from './WatermarkPdf';

const WatermarkPdfPage = () => {
  return (
    <Sidebar title="Watermark PDF">
      <WatermarkPdf />

      <WatermarkPdfContent />

      <ToolGuide slug="watermark-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={watermarkPdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default WatermarkPdfPage;
