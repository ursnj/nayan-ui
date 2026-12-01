import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { textToBinaryTags } from '@/services/Tags';
import { TextToBinaryContent } from './TextToolsContent';
import TextToBinary from './TextToBinary';

const TextToBinaryPage = () => {
  return (
    <Sidebar title="Text to Binary">
      <TextToBinary />

      <TextToBinaryContent />

      <ToolGuide slug="text-to-binary" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={textToBinaryTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default TextToBinaryPage;
