import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { wordToPdfTags } from '@/services/Tags';
import { WordToPdfContent } from './PdfToolsContent';
import WordToPdf from './WordToPdf';

const WordToPdfPage = () => {
  return (
    <Sidebar title="Word to PDF">
      <WordToPdf />

      <WordToPdfContent />

      <ToolGuide slug="word-to-pdf" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={wordToPdfTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default WordToPdfPage;
