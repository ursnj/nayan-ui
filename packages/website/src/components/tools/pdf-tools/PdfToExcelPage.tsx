import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { pdfToExcelTags } from '@/services/Tags';
import { PdfToExcelContent } from './PdfToolsContent';
import PdfToExcel from './PdfToExcel';

const PdfToExcelPage = () => {
  return (
    <Sidebar title="PDF to Excel">
      <PdfToExcel />

      <PdfToExcelContent />

      <ToolGuide slug="pdf-to-excel" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={pdfToExcelTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default PdfToExcelPage;
