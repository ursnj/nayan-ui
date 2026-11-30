import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import { xmlToCsvTags } from '@/services/Tags';
import { XmlToCsvContent } from './XmlToolsContent';
import XmlToCsv from './XmlToCsv';

const XmlToCsvPage = () => {
  return (
    <Sidebar title="XML to CSV">
      <XmlToCsv />

      <XmlToCsvContent />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={xmlToCsvTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default XmlToCsvPage;
