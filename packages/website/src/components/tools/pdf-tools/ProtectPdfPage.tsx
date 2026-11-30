import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import { protectPdfTags } from '@/services/Tags';
import { ProtectPdfContent } from './PdfToolsContent';
import ProtectPdf from './ProtectPdf';

const ProtectPdfPage = () => {
  return (
    <Sidebar title="Protect PDF">
      <ProtectPdf />

      <ProtectPdfContent />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={protectPdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default ProtectPdfPage;
