import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { imageExifViewerTags } from '@/services/Tags';
import { ImageExifViewerContent } from './ImageToolsContent';
import ImageExifViewer from './ImageExifViewer';

const ImageExifViewerPage = () => {
  return (
    <Sidebar title="Image EXIF Viewer">
      <ImageExifViewer />

      <ImageExifViewerContent />

      <ToolGuide slug="image-exif-viewer" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={imageExifViewerTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default ImageExifViewerPage;
