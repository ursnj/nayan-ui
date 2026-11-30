import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { rotateImageTags } from '@/services/Tags';
import { RotateImageContent } from './ImageToolsContent';
import RotateImage from './RotateImage';

const RotateImagePage = () => {
  return (
    <Sidebar title="Rotate Image">
      <RotateImage />

      <RotateImageContent />

      <ToolGuide slug="rotate-image" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={rotateImageTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default RotateImagePage;
