import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { faviconGeneratorTags } from '@/services/Tags';
import { FaviconGeneratorContent } from './ImageToolsContent';
import FaviconGenerator from './FaviconGenerator';

const FaviconGeneratorPage = () => {
  return (
    <Sidebar title="Favicon Generator">
      <FaviconGenerator />

      <FaviconGeneratorContent />

      <ToolGuide slug="favicon-generator" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={faviconGeneratorTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default FaviconGeneratorPage;
