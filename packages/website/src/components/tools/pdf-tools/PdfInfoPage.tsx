import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { pdfInfoTags } from '@/services/Tags';
import { PdfInfoContent } from './PdfToolsContent';
import PdfInfo from './PdfInfo';

const PdfInfoPage = () => {
  return (
    <Sidebar title="PDF Info">
      <PdfInfo />

      <PdfInfoContent />

      <ToolGuide slug="pdf-info" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={pdfInfoTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default PdfInfoPage;
