import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { cropImageTags } from '@/services/Tags';
import { CropImageContent } from './ImageToolsContent';
import CropImage from './CropImage';

const CropImagePage = () => {
  return (
    <Sidebar title="Crop Image">
      <CropImage />

      <CropImageContent />

      <ToolGuide slug="crop-image" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={cropImageTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default CropImagePage;
