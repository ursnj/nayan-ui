import Devtools from '@/components/tools/Devtools';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema, buildCollectionSchema, buildPageMetadata } from '@/services/seo';
import { tagsForToolPath, toolTopics } from '@/services/tool-topics';

const page = {
  title: 'Developer Tools',
  description:
    'Guides for working with PDFs, images, structured data, text, and SEO, plus documentation for the Nayan UI and AI command-line packages.',
  path: '/tools',
  keywords: tagsForToolPath('/tools').map(({ text }) => text).join(', '),
  ogType: 'website'
};

export const metadata = buildPageMetadata(page);

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` }
  ]),
  buildCollectionSchema({
    ...page,
    entries: toolTopics.flatMap(({ tools }) => tools.map(({ title, link }) => ({ title, path: link })))
  })
];

export default function DevtoolsPage() {
  return (
    <>
      <JsonLd data={schemas} />
      <Devtools />
    </>
  );
}
