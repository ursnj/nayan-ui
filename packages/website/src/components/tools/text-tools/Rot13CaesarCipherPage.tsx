import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { rot13CaesarCipherTags } from '@/services/Tags';
import { Rot13CaesarCipherContent } from './TextToolsContent';
import Rot13CaesarCipher from './Rot13CaesarCipher';

const Rot13CaesarCipherPage = () => {
  return (
    <Sidebar title="ROT13 / Caesar Cipher">
      <Rot13CaesarCipher />

      <Rot13CaesarCipherContent />

      <ToolGuide slug="rot13-caesar-cipher" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={rot13CaesarCipherTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default Rot13CaesarCipherPage;
