import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { jsonSchemaValidatorTags } from '@/services/Tags';
import { JsonSchemaValidatorContent } from './JsonToolsContent';
import JsonSchemaValidator from './JsonSchemaValidator';

const JsonSchemaValidatorPage = () => {
  return (
    <Sidebar title="JSON Schema Validator">
      <JsonSchemaValidator />

      <JsonSchemaValidatorContent />

      <ToolGuide slug="json-schema-validator" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={jsonSchemaValidatorTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default JsonSchemaValidatorPage;
