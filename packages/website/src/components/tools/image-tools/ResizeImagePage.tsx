import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { resizeImageTags } from '@/services/Tags';
import { ResizeImageContent } from './ImageToolsContent';
import ResizeImage from './ResizeImage';

const ResizeImagePage = () => {
  return (
    <Sidebar title="Resize Image">
      <ResizeImage />

      <ResizeImageContent />

      <ToolGuide slug="resize-image" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={resizeImageTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default ResizeImagePage;
