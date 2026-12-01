import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { cssMinifierTags } from '@/services/Tags';
import { CssMinifierContent } from './DevToolsContent';
import CssMinifier from './CssMinifier';

const CssMinifierPage = () => {
  return (
    <Sidebar title="CSS Minifier">
      <CssMinifier />

      <CssMinifierContent />

      <ToolGuide slug="css-minifier" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={cssMinifierTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default CssMinifierPage;
