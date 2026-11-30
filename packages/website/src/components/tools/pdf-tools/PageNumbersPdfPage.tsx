import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { pageNumbersPdfTags } from '@/services/Tags';
import { PageNumbersPdfContent } from './PdfToolsContent';
import PageNumbersPdf from './PageNumbersPdf';

const PageNumbersPdfPage = () => {
  return (
    <Sidebar title="Page Numbers">
      <PageNumbersPdf />

      <PageNumbersPdfContent />

      <ToolGuide slug="page-numbers-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={pageNumbersPdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default PageNumbersPdfPage;
