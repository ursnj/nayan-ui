import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { convertImageTags } from '@/services/Tags';
import { ConvertImageContent } from './ImageToolsContent';
import ConvertImage from './ConvertImage';

const ConvertImagePage = () => {
  return (
    <Sidebar title="Convert Image">
      <ConvertImage />

      <ConvertImageContent />

      <ToolGuide slug="convert-image" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={convertImageTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default ConvertImagePage;
