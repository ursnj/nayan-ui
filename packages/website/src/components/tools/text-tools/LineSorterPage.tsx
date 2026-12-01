import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { lineSorterTags } from '@/services/Tags';
import { LineSorterContent } from './TextToolsContent';
import LineSorter from './LineSorter';

const LineSorterPage = () => {
  return (
    <Sidebar title="Line Sorter">
      <LineSorter />

      <LineSorterContent />

      <ToolGuide slug="line-sorter" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={lineSorterTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default LineSorterPage;
