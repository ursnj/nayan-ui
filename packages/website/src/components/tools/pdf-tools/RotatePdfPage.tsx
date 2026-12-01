import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { rotatePdfTags } from '@/services/Tags';
import { RotatePdfContent } from './PdfToolsContent';
import RotatePdf from './RotatePdf';

const RotatePdfPage = () => {
  return (
    <Sidebar title="Rotate PDF">
      <RotatePdf />

      <RotatePdfContent />

      <ToolGuide slug="rotate-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={rotatePdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default RotatePdfPage;
