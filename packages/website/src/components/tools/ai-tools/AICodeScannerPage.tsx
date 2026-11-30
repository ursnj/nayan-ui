import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { aiScannerTags } from '@/services/Tags';
import AICodeScanner from './AICodeScanner';

const AICodeScannerPage = () => {
  return (
    <Sidebar title="AI Code Scanner">
      <AICodeScanner />

      <ToolGuide slug="ai-code-scanner" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={aiScannerTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default AICodeScannerPage;
