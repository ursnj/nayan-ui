import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { watermarkImageTags } from '@/services/Tags';
import { WatermarkImageContent } from './ImageToolsContent';
import WatermarkImage from './WatermarkImage';

const WatermarkImagePage = () => {
  return (
    <Sidebar title="Watermark Image">
      <WatermarkImage />

      <WatermarkImageContent />

      <ToolGuide slug="watermark-image" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={watermarkImageTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default WatermarkImagePage;
