import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { flipImageTags } from '@/services/Tags';
import { FlipImageContent } from './ImageToolsContent';
import FlipImage from './FlipImage';

const FlipImagePage = () => {
  return (
    <Sidebar title="Flip Image">
      <FlipImage />

      <FlipImageContent />

      <ToolGuide slug="flip-image" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={flipImageTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default FlipImagePage;
