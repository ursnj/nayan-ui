import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { caseConverterTags } from '@/services/Tags';
import { CaseConverterContent } from './TextToolsContent';
import CaseConverter from './CaseConverter';

const CaseConverterPage = () => {
  return (
    <Sidebar title="Case Converter">
      <CaseConverter />

      <CaseConverterContent />

      <ToolGuide slug="case-converter" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={caseConverterTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default CaseConverterPage;
