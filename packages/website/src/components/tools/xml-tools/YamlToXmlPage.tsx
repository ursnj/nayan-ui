import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { yamlToXmlTags } from '@/services/Tags';
import { YamlToXmlContent } from './XmlToolsContent';
import YamlToXml from './YamlToXml';

const YamlToXmlPage = () => {
  return (
    <Sidebar title="YAML to XML">
      <YamlToXml />

      <YamlToXmlContent />

      <ToolGuide slug="yaml-to-xml" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={yamlToXmlTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default YamlToXmlPage;
