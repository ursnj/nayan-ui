import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { textCompareTags } from '@/services/Tags';
import { TextCompareContent } from './TextToolsContent';
import TextCompare from './TextCompare';

const TextComparePage = () => {
  return (
    <Sidebar title="Text Compare">
      <TextCompare />

      <TextCompareContent />

      <ToolGuide slug="text-compare" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={textCompareTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default TextComparePage;
