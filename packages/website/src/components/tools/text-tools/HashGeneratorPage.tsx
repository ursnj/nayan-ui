import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { hashGeneratorTags } from '@/services/Tags';
import { HashGeneratorContent } from './TextToolsContent';
import HashGenerator from './HashGenerator';

const HashGeneratorPage = () => {
  return (
    <Sidebar title="Hash Generator">
      <HashGenerator />

      <HashGeneratorContent />

      <ToolGuide slug="hash-generator" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={hashGeneratorTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default HashGeneratorPage;
