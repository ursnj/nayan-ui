import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { repairPdfTags } from '@/services/Tags';
import { RepairPdfContent } from './PdfToolsContent';
import RepairPdf from './RepairPdf';

const RepairPdfPage = () => {
  return (
    <Sidebar title="Repair PDF">
      <RepairPdf />

      <RepairPdfContent />

      <ToolGuide slug="repair-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={repairPdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default RepairPdfPage;
