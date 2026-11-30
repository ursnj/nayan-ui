import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { slugGeneratorTags } from '@/services/Tags';
import { SlugGeneratorContent } from './TextToolsContent';
import SlugGenerator from './SlugGenerator';

const SlugGeneratorPage = () => {
  return (
    <Sidebar title="Slug Generator">
      <SlugGenerator />

      <SlugGeneratorContent />

      <ToolGuide slug="slug-generator" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={slugGeneratorTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default SlugGeneratorPage;
