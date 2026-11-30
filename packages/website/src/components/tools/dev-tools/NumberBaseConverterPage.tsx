import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { numberBaseConverterTags } from '@/services/Tags';
import { NumberBaseConverterContent } from './DevToolsContent';
import NumberBaseConverter from './NumberBaseConverter';

const NumberBaseConverterPage = () => {
  return (
    <Sidebar title="Number Base Converter">
      <NumberBaseConverter />

      <NumberBaseConverterContent />

      <ToolGuide slug="number-base-converter" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={numberBaseConverterTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default NumberBaseConverterPage;
