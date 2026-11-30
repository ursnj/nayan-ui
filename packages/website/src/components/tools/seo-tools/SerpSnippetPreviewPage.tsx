import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import { serpSnippetPreviewTags } from '@/services/Tags';
import { SerpSnippetPreviewContent } from './SeoToolsContent';
import SerpSnippetPreview from './SerpSnippetPreview';

const SerpSnippetPreviewPage = () => {
  return (
    <Sidebar title="Google SERP Snippet Preview">
      <SerpSnippetPreview />

      <SerpSnippetPreviewContent />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={serpSnippetPreviewTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default SerpSnippetPreviewPage;
