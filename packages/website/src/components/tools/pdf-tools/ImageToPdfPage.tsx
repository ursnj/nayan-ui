import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { imageToPdfTags } from '@/services/Tags';
import { ImageToPdfContent } from './PdfToolsContent';
import ImageToPdf from './ImageToPdf';

const ImageToPdfPage = () => {
  return (
    <Sidebar title="Image to PDF">
      <ImageToPdf />

      <ImageToPdfContent />

      <ToolGuide slug="image-to-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={imageToPdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default ImageToPdfPage;
