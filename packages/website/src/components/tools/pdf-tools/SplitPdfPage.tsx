import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { splitPdfTags } from '@/services/Tags';
import { SplitPdfContent } from './PdfToolsContent';
import SplitPdf from './SplitPdf';

const SplitPdfPage = () => {
  return (
    <Sidebar title="Split PDF">
      <SplitPdf />

      <SplitPdfContent />

      <ToolGuide slug="split-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={splitPdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default SplitPdfPage;
