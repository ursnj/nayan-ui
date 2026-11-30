import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { schemaMarkupGeneratorTags } from '@/services/Tags';
import { SchemaMarkupGeneratorContent } from './SeoToolsContent';
import SchemaMarkupGenerator from './SchemaMarkupGenerator';

const SchemaMarkupGeneratorPage = () => {
  return (
    <Sidebar title="Schema Markup Generator">
      <SchemaMarkupGenerator />

      <SchemaMarkupGeneratorContent />

      <ToolGuide slug="schema-markup-generator" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={schemaMarkupGeneratorTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default SchemaMarkupGeneratorPage;
