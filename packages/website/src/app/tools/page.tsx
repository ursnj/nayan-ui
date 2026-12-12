import Devtools from '@/components/tools/Devtools';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema, buildPageMetadata } from '@/services/seo';
import { tagsForToolPath } from '@/services/tool-topics';

export const metadata = buildPageMetadata({
  title: 'Developer Tools',
  description:
    'Guides for working with PDFs, images, structured data, text, and SEO, plus documentation for the Nayan UI and AI command-line packages.',
  path: '/tools',
  keywords: tagsForToolPath('/tools').map(({ text }) => text).join(', ')
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` }
  ])
];

export default function DevtoolsPage() {
  return (
    <>
      <JsonLd data={schemas} />
      <Devtools />
    </>
  );
}
