import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { xmlToJsonTags } from '@/services/Tags';
import { XmlToJsonContent } from './XmlToolsContent';
import XmlToJson from './XmlToJson';

const XmlToJsonPage = () => {
  return (
    <Sidebar title="XML to JSON">
      <XmlToJson />

      <XmlToJsonContent />

      <ToolGuide slug="xml-to-json" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={xmlToJsonTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default XmlToJsonPage;
