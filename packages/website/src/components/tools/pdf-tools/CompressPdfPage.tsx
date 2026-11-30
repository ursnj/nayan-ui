import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { compressPdfTags } from '@/services/Tags';
import { CompressPdfContent } from './PdfToolsContent';
import CompressPdf from './CompressPdf';

const CompressPdfPage = () => {
  return (
    <Sidebar title="Compress PDF">
      <CompressPdf />

      <CompressPdfContent />

      <ToolGuide slug="compress-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={compressPdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default CompressPdfPage;
