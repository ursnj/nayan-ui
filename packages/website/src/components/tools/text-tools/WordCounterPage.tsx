import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { wordCounterTags } from '@/services/Tags';
import { WordCounterContent } from './TextToolsContent';
import WordCounter from './WordCounter';

const WordCounterPage = () => {
  return (
    <Sidebar title="Word Counter">
      <WordCounter />

      <WordCounterContent />

      <ToolGuide slug="word-counter" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={wordCounterTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default WordCounterPage;
