import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { colorConverterTags } from '@/services/Tags';
import { ColorConverterContent } from './DevToolsContent';
import ColorConverter from './ColorConverter';

const ColorConverterPage = () => {
  return (
    <Sidebar title="Color Converter">
      <ColorConverter />

      <ColorConverterContent />

      <ToolGuide slug="color-converter" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={colorConverterTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default ColorConverterPage;
