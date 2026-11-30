import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { unlockPdfTags } from '@/services/Tags';
import { UnlockPdfContent } from './PdfToolsContent';
import UnlockPdf from './UnlockPdf';

const UnlockPdfPage = () => {
  return (
    <Sidebar title="Unlock PDF">
      <UnlockPdf />

      <UnlockPdfContent />

      <ToolGuide slug="unlock-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={unlockPdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default UnlockPdfPage;
