import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { pptToPdfTags } from '@/services/Tags';
import { PptToPdfContent } from './PdfToolsContent';
import PptToPdf from './PptToPdf';

const PptToPdfPage = () => {
  return (
    <Sidebar title="PowerPoint to PDF">
      <PptToPdf />

      <PptToPdfContent />

      <ToolGuide slug="ppt-to-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={pptToPdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default PptToPdfPage;
