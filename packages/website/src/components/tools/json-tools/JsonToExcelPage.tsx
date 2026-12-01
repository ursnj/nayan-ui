import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { jsonToExcelTags } from '@/services/Tags';
import { JsonToExcelContent } from './JsonToolsContent';
import JsonToExcel from './JsonToExcel';

const JsonToExcelPage = () => {
  return (
    <Sidebar title="JSON to Excel">
      <JsonToExcel />

      <JsonToExcelContent />

      <ToolGuide slug="json-to-excel" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={jsonToExcelTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default JsonToExcelPage;
