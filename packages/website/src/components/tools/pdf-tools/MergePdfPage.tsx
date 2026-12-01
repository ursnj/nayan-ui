import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { mergePdfTags } from '@/services/Tags';
import { MergePdfContent } from './PdfToolsContent';
import MergePdf from './MergePdf';

const MergePdfPage = () => {
  return (
    <Sidebar title="Merge PDF">
      <MergePdf />

      <MergePdfContent />

      <ToolGuide slug="merge-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={mergePdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default MergePdfPage;
