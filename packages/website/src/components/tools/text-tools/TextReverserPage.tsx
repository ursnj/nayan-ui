import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { textReverserTags } from '@/services/Tags';
import { TextReverserContent } from './TextToolsContent';
import TextReverser from './TextReverser';

const TextReverserPage = () => {
  return (
    <Sidebar title="Text Reverser">
      <TextReverser />

      <TextReverserContent />

      <ToolGuide slug="text-reverser" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={textReverserTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default TextReverserPage;
