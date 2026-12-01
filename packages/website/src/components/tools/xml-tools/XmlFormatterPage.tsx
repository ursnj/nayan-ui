import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { xmlFormatterTags } from '@/services/Tags';
import { XmlFormatterContent } from './XmlToolsContent';
import XmlFormatter from './XmlFormatter';

const XmlFormatterPage = () => {
  return (
    <Sidebar title="XML Formatter">
      <XmlFormatter />

      <XmlFormatterContent />

      <ToolGuide slug="xml-formatter" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={xmlFormatterTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default XmlFormatterPage;
