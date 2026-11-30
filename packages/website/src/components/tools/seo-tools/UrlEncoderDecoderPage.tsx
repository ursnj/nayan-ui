import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { urlEncoderDecoderTags } from '@/services/Tags';
import { UrlEncoderDecoderContent } from './SeoToolsContent';
import UrlEncoderDecoder from './UrlEncoderDecoder';

const UrlEncoderDecoderPage = () => {
  return (
    <Sidebar title="URL Encoder/Decoder">
      <UrlEncoderDecoder />

      <UrlEncoderDecoderContent />

      <ToolGuide slug="url-encoder-decoder" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={urlEncoderDecoderTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default UrlEncoderDecoderPage;
