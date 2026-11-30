import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { letterFrequencyAnalyzerTags } from '@/services/Tags';
import { LetterFrequencyAnalyzerContent } from './TextToolsContent';
import LetterFrequencyAnalyzer from './LetterFrequencyAnalyzer';

const LetterFrequencyAnalyzerPage = () => {
  return (
    <Sidebar title="Letter Frequency Analyzer">
      <LetterFrequencyAnalyzer />

      <LetterFrequencyAnalyzerContent />

      <ToolGuide slug="letter-frequency-analyzer" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={letterFrequencyAnalyzerTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default LetterFrequencyAnalyzerPage;
