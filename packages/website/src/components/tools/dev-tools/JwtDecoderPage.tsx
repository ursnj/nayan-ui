import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { jwtDecoderTags } from '@/services/Tags';
import { JwtDecoderContent } from './DevToolsContent';
import JwtDecoder from './JwtDecoder';

const JwtDecoderPage = () => {
  return (
    <Sidebar title="JWT Decoder">
      <JwtDecoder />

      <JwtDecoderContent />

      <ToolGuide slug="jwt-decoder" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={jwtDecoderTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default JwtDecoderPage;
