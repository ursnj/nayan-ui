import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import { cropImageTags } from '@/services/Tags';
import { CropImageContent } from './ImageToolsContent';
import CropImage from './CropImage';

const CropImagePage = () => {
  return (
    <Sidebar title="Crop Image">
      <CropImage />

      <CropImageContent />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={cropImageTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default CropImagePage;
