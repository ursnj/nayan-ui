import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { xmlToExcelTags } from '@/services/Tags';
import { XmlToExcelContent } from './XmlToolsContent';
import XmlToExcel from './XmlToExcel';

const XmlToExcelPage = () => {
  return (
    <Sidebar title="XML to Excel">
      <XmlToExcel />

      <XmlToExcelContent />

      <ToolGuide slug="xml-to-excel" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={xmlToExcelTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default XmlToExcelPage;
