import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { signPdfTags } from '@/services/Tags';
import { SignPdfContent } from './PdfToolsContent';
import SignPdf from './SignPdf';

const SignPdfPage = () => {
  return (
    <Sidebar title="Sign PDF">
      <SignPdf />

      <SignPdfContent />

      <ToolGuide slug="sign-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={signPdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default SignPdfPage;
