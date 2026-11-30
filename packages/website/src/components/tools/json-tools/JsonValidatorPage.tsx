import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { jsonValidatorTags } from '@/services/Tags';
import { JsonValidatorContent } from './JsonToolsContent';
import JsonValidator from './JsonValidator';

const JsonValidatorPage = () => {
  return (
    <Sidebar title="JSON Validator">
      <JsonValidator />

      <JsonValidatorContent />

      <ToolGuide slug="json-validator" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={jsonValidatorTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default JsonValidatorPage;
