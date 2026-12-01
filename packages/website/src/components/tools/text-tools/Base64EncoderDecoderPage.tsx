import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { base64EncoderDecoderTags } from '@/services/Tags';
import { Base64EncoderDecoderContent } from './TextToolsContent';
import Base64EncoderDecoder from './Base64EncoderDecoder';

const Base64EncoderDecoderPage = () => {
  return (
    <Sidebar title="Base64 Encoder/Decoder">
      <Base64EncoderDecoder />

      <Base64EncoderDecoderContent />

      <ToolGuide slug="base64-encoder-decoder" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={base64EncoderDecoderTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default Base64EncoderDecoderPage;
