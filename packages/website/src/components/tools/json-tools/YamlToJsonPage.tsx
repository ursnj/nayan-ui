import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { yamlToJsonTags } from '@/services/Tags';
import { YamlToJsonContent } from './JsonToolsContent';
import YamlToJson from './YamlToJson';

const YamlToJsonPage = () => {
  return (
    <Sidebar title="YAML to JSON">
      <YamlToJson />

      <YamlToJsonContent />

      <ToolGuide slug="yaml-to-json" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={yamlToJsonTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default YamlToJsonPage;
