import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import { imageColorPickerTags } from '@/services/Tags';
import { ImageColorPickerContent } from './ImageToolsContent';
import ImageColorPicker from './ImageColorPicker';

const ImageColorPickerPage = () => {
  return (
    <Sidebar title="Image Color Picker">
      <ImageColorPicker />

      <ImageColorPickerContent />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={imageColorPickerTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default ImageColorPickerPage;
