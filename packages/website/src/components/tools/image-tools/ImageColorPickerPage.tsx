import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { imageColorPickerTags } from '@/services/Tags';
import { ImageColorPickerContent } from './ImageToolsContent';
import ImageColorPicker from './ImageColorPicker';

const ImageColorPickerPage = () => {
  return (
    <Sidebar title="Image Color Picker">
      <ImageColorPicker />

      <ImageColorPickerContent />

      <ToolGuide slug="image-color-picker" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={imageColorPickerTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default ImageColorPickerPage;
