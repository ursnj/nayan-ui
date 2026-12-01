import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { morseCodeConverterTags } from '@/services/Tags';
import { MorseCodeConverterContent } from './TextToolsContent';
import MorseCodeConverter from './MorseCodeConverter';

const MorseCodeConverterPage = () => {
  return (
    <Sidebar title="Morse Code Converter">
      <MorseCodeConverter />

      <MorseCodeConverterContent />

      <ToolGuide slug="morse-code-converter" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={morseCodeConverterTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default MorseCodeConverterPage;
