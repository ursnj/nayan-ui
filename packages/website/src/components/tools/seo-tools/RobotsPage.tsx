import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { robotsTags } from '@/services/Tags';
import { RobotsGeneratorContent } from './SeoToolsContent';
import RobotsGenerator from './RobotsGenerator';

const RobotsPage = () => {
  return (
    <Sidebar title="Robots.txt Generator">
      <RobotsGenerator />

      <RobotsGeneratorContent />

      <ToolGuide slug="robots-generator" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={robotsTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default RobotsPage;
