import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { cssGradientGeneratorTags } from '@/services/Tags';
import { CssGradientGeneratorContent } from './DevToolsContent';
import CssGradientGenerator from './CssGradientGenerator';

const CssGradientGeneratorPage = () => {
  return (
    <Sidebar title="CSS Gradient Generator">
      <CssGradientGenerator />

      <CssGradientGeneratorContent />

      <ToolGuide slug="css-gradient-generator" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={cssGradientGeneratorTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default CssGradientGeneratorPage;
