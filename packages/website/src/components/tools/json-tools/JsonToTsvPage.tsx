import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { jsonToTsvTags } from '@/services/Tags';
import { JsonToTsvContent } from './JsonToolsContent';
import JsonToTsv from './JsonToTsv';

const JsonToTsvPage = () => {
  return (
    <Sidebar title="JSON to TSV">
      <JsonToTsv />

      <JsonToTsvContent />

      <ToolGuide slug="json-to-tsv" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={jsonToTsvTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default JsonToTsvPage;
