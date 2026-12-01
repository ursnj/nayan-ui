import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { jsonFlattenUnflattenTags } from '@/services/Tags';
import { JsonFlattenUnflattenContent } from './JsonToolsContent';
import JsonFlattenUnflatten from './JsonFlattenUnflatten';

const JsonFlattenUnflattenPage = () => {
  return (
    <Sidebar title="JSON Flatten/Unflatten">
      <JsonFlattenUnflatten />

      <JsonFlattenUnflattenContent />

      <ToolGuide slug="json-flatten-unflatten" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={jsonFlattenUnflattenTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default JsonFlattenUnflattenPage;
