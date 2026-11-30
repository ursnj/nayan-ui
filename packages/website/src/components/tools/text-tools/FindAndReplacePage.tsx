import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { findAndReplaceTags } from '@/services/Tags';
import { FindAndReplaceContent } from './TextToolsContent';
import FindAndReplace from './FindAndReplace';

const FindAndReplacePage = () => {
  return (
    <Sidebar title="Find & Replace">
      <FindAndReplace />

      <FindAndReplaceContent />

      <ToolGuide slug="find-and-replace" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={findAndReplaceTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default FindAndReplacePage;
