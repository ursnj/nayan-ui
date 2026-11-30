import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { cronExpressionParserTags } from '@/services/Tags';
import { CronExpressionParserContent } from './DevToolsContent';
import CronExpressionParser from './CronExpressionParser';

const CronExpressionParserPage = () => {
  return (
    <Sidebar title="Cron Expression Parser">
      <CronExpressionParser />

      <CronExpressionParserContent />

      <ToolGuide slug="cron-expression-parser" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={cronExpressionParserTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default CronExpressionParserPage;
