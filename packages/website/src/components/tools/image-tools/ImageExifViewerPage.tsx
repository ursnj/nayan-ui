import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import { imageExifViewerTags } from '@/services/Tags';
import { ImageExifViewerContent } from './ImageToolsContent';
import ImageExifViewer from './ImageExifViewer';

const ImageExifViewerPage = () => {
  return (
    <Sidebar title="Image EXIF Viewer">
      <ImageExifViewer />

      <ImageExifViewerContent />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={imageExifViewerTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default ImageExifViewerPage;
