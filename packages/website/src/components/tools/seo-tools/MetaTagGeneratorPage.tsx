import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { metaTagGeneratorTags } from '@/services/Tags';
import { MetaTagGeneratorContent } from './SeoToolsContent';
import MetaTagGenerator from './MetaTagGenerator';

const MetaTagGeneratorPage = () => {
  return (
    <Sidebar title="Meta Tag Generator">
      <MetaTagGenerator />

      <MetaTagGeneratorContent />

      <ToolGuide slug="meta-tag-generator" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={metaTagGeneratorTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default MetaTagGeneratorPage;
