import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { extractImagesFromPdfTags } from '@/services/Tags';
import { ExtractImagesFromPdfContent } from './PdfToolsContent';
import ExtractImagesFromPdf from './ExtractImagesFromPdf';

const ExtractImagesFromPdfPage = () => {
  return (
    <Sidebar title="Extract Images from PDF">
      <ExtractImagesFromPdf />

      <ExtractImagesFromPdfContent />

      <ToolGuide slug="extract-images-from-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={extractImagesFromPdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default ExtractImagesFromPdfPage;
