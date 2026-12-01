import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { jsonDiffTags } from '@/services/Tags';
import { JsonDiffContent } from './JsonToolsContent';
import JsonDiff from './JsonDiff';

const JsonDiffPage = () => {
  return (
    <Sidebar title="JSON Diff">
      <JsonDiff />

      <JsonDiffContent />

      <ToolGuide slug="json-diff" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={jsonDiffTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default JsonDiffPage;
