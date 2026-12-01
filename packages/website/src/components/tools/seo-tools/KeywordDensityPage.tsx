import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { keywordDensityTags } from '@/services/Tags';
import { KeywordDensityContent } from './SeoToolsContent';
import KeywordDensityAnalyzer from './KeywordDensityAnalyzer';

const KeywordDensityPage = () => {
  return (
    <Sidebar title="Keyword Density Analyzer">
      <KeywordDensityAnalyzer />

      <KeywordDensityContent />

      <ToolGuide slug="keyword-density" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={keywordDensityTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default KeywordDensityPage;
