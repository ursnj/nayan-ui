import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { qrCodeGeneratorTags } from '@/services/Tags';
import { QrCodeGeneratorContent } from './DevToolsContent';
import QrCodeGenerator from './QrCodeGenerator';

const QrCodeGeneratorPage = () => {
  return (
    <Sidebar title="QR Code Generator">
      <QrCodeGenerator />

      <QrCodeGeneratorContent />

      <ToolGuide slug="qr-code-generator" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={qrCodeGeneratorTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default QrCodeGeneratorPage;
