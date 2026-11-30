import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import ToolGuide from '@/components/tools/ToolGuide';
import { openGraphPreviewTags } from '@/services/Tags';
import { OpenGraphPreviewContent } from './SeoToolsContent';
import OpenGraphPreview from './OpenGraphPreview';

const OpenGraphPreviewPage = () => {
  return (
    <Sidebar title="Open Graph Preview">
      <OpenGraphPreview />

      <OpenGraphPreviewContent />

      <ToolGuide slug="open-graph-preview" />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={openGraphPreviewTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default OpenGraphPreviewPage;
