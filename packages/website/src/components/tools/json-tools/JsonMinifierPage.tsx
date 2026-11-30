import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { jsonMinifierTags } from '@/services/Tags';
import { JsonMinifierContent } from './JsonToolsContent';
import JsonMinifier from './JsonMinifier';

const JsonMinifierPage = () => {
  return (
    <Sidebar title="JSON Minifier">
      <JsonMinifier />

      <JsonMinifierContent />

      <ToolGuide slug="json-minifier" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={jsonMinifierTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default JsonMinifierPage;
