import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { uuidGeneratorTags } from '@/services/Tags';
import { UuidGeneratorContent } from './DevToolsContent';
import UuidGenerator from './UuidGenerator';

const UuidGeneratorPage = () => {
  return (
    <Sidebar title="UUID Generator">
      <UuidGenerator />

      <UuidGeneratorContent />

      <ToolGuide slug="uuid-generator" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={uuidGeneratorTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default UuidGeneratorPage;
