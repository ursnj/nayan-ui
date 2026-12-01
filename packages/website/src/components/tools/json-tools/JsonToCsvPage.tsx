import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { jsonToCsvTags } from '@/services/Tags';
import { JsonToCsvContent } from './JsonToolsContent';
import JsonToCsv from './JsonToCsv';

const JsonToCsvPage = () => {
  return (
    <Sidebar title="JSON to CSV">
      <JsonToCsv />

      <JsonToCsvContent />

      <ToolGuide slug="json-to-csv" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={jsonToCsvTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default JsonToCsvPage;
