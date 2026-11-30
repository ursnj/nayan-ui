import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { csvToXmlTags } from '@/services/Tags';
import { CsvToXmlContent } from './XmlToolsContent';
import CsvToXml from './CsvToXml';

const CsvToXmlPage = () => {
  return (
    <Sidebar title="CSV to XML">
      <CsvToXml />

      <CsvToXmlContent />

      <ToolGuide slug="csv-to-xml" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={csvToXmlTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default CsvToXmlPage;
