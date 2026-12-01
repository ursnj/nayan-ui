import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { loremIpsumGeneratorTags } from '@/services/Tags';
import { LoremIpsumGeneratorContent } from './TextToolsContent';
import LoremIpsumGenerator from './LoremIpsumGenerator';

const LoremIpsumGeneratorPage = () => {
  return (
    <Sidebar title="Lorem Ipsum Generator">
      <LoremIpsumGenerator />

      <LoremIpsumGeneratorContent />

      <ToolGuide slug="lorem-ipsum-generator" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={loremIpsumGeneratorTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default LoremIpsumGeneratorPage;
