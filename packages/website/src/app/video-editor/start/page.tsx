import { NText } from 'nayan-ui/components';
import JsonLd from '@/components/helpers/JsonLd';
import TagsList from '@/components/helpers/TagsList';
import Workspace from '@/components/video-editor/Workspace';
import { SITE_NAME, SITE_URL, VIDEO_EDITOR_NAME, buildBreadcrumbSchema, buildPageMetadata, platformPageTitle } from '@/services/seo';
import { tagsForReference } from '@/services/ui/reference-tags';

const path = '/video-editor/start';
const title = platformPageTitle(`${VIDEO_EDITOR_NAME} Workspace`, 'the Web');
const description = 'Open the Nayan Video Editor workspace. Import clips, edit on a multi-track timeline, and export video from your browser with media kept on your device.';
const tags = tagsForReference(path);

export const metadata = buildPageMetadata({
  title, description, path, keywords: tags.map(({ text }) => text).join(', '), ogType: 'website'
});

export default function VideoEditorStartPage() {
  return (
    <>
      <JsonLd data={[
        buildBreadcrumbSchema([
          { name: 'Home', url: SITE_URL },
          { name: VIDEO_EDITOR_NAME, url: `${SITE_URL}/video-editor` },
          { name: 'Editor Workspace', url: SITE_URL + path }
        ]),
        {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: title,
          description,
          url: SITE_URL + path,
          isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL },
          mainEntity: { '@id': `${SITE_URL}/video-editor#software` }
        }
      ]} />
      <NText tag="h1" className="sr-only">{title}</NText>
      <Workspace topics={<TagsList tags={tags} />} />
    </>
  );
}
