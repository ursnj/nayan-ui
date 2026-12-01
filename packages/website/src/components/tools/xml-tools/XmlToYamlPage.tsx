import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { xmlToYamlTags } from '@/services/Tags';
import { XmlToYamlContent } from './XmlToolsContent';
import XmlToYaml from './XmlToYaml';

const XmlToYamlPage = () => {
  return (
    <Sidebar title="XML to YAML">
      <XmlToYaml />

      <XmlToYamlContent />

      <ToolGuide slug="xml-to-yaml" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={xmlToYamlTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default XmlToYamlPage;
