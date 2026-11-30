import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { serpSnippetPreviewTags } from '@/services/Tags';
import { SerpSnippetPreviewContent } from './SeoToolsContent';
import SerpSnippetPreview from './SerpSnippetPreview';

const SerpSnippetPreviewPage = () => {
  return (
    <Sidebar title="Google SERP Snippet Preview">
      <SerpSnippetPreview />

      <SerpSnippetPreviewContent />

      <ToolGuide slug="serp-snippet-preview" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={serpSnippetPreviewTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default SerpSnippetPreviewPage;
