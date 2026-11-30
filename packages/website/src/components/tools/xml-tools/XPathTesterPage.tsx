import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import { xpathTesterTags } from '@/services/Tags';
import { XPathTesterContent } from './XmlToolsContent';
import XPathTester from './XPathTester';

const XPathTesterPage = () => {
  return (
    <Sidebar title="XPath Tester">
      <XPathTester />

      <XPathTesterContent />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={xpathTesterTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default XPathTesterPage;
