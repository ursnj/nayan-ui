import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { characterCounterTags } from '@/services/Tags';
import { CharacterCounterContent } from './TextToolsContent';
import CharacterCounter from './CharacterCounter';

const CharacterCounterPage = () => {
  return (
    <Sidebar title="Character Counter">
      <CharacterCounter />

      <CharacterCounterContent />

      <ToolGuide slug="character-counter" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={characterCounterTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default CharacterCounterPage;
