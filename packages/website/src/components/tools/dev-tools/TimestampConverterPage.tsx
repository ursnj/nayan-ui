import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { timestampConverterTags } from '@/services/Tags';
import { TimestampConverterContent } from './DevToolsContent';
import TimestampConverter from './TimestampConverter';

const TimestampConverterPage = () => {
  return (
    <Sidebar title="Timestamp Converter">
      <TimestampConverter />

      <TimestampConverterContent />

      <ToolGuide slug="timestamp-converter" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={timestampConverterTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default TimestampConverterPage;
