import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { organizePdfTags } from '@/services/Tags';
import { OrganizePdfContent } from './PdfToolsContent';
import OrganizePdf from './OrganizePdf';

const OrganizePdfPage = () => {
  return (
    <Sidebar title="Organize PDF">
      <OrganizePdf />

      <OrganizePdfContent />

      <ToolGuide slug="organize-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={organizePdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default OrganizePdfPage;
