import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { regexTesterTags } from '@/services/Tags';
import { RegexTesterContent } from './TextToolsContent';
import RegexTester from './RegexTester';

const RegexTesterPage = () => {
  return (
    <Sidebar title="Regex Tester">
      <RegexTester />

      <RegexTesterContent />

      <ToolGuide slug="regex-tester" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={regexTesterTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default RegexTesterPage;
