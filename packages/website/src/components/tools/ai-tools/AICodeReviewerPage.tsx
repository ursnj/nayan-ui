import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { aiReviewTags } from '@/services/Tags';
import AICodeReviewer from './AICodeReviewer';

const AICodeReviewerPage = () => {
  return (
    <Sidebar title="AI Code Reviewer">
      <AICodeReviewer />

      <ToolGuide slug="ai-code-reviewer" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={aiReviewTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default AICodeReviewerPage;
