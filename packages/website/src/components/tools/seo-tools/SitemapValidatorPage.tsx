import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { sitemapValidatorTags } from '@/services/Tags';
import { SitemapValidatorContent } from './SeoToolsContent';
import SitemapValidator from './SitemapValidator';

const SitemapValidatorPage = () => {
  return (
    <Sidebar title="Sitemap Validator">
      <SitemapValidator />

      <SitemapValidatorContent />

      <ToolGuide slug="sitemap-validator" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={sitemapValidatorTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default SitemapValidatorPage;
