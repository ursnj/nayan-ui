import FindAndReplacePage from '@/components/tools/text-tools/FindAndReplacePage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'Find & Replace',
  description: 'Search and replace text with regex support.',
  path: '/tools/find-and-replace',
  keywords:
    'find and replace, text search replace, online find replace, regex find replace, bulk text replace, text replacement tool, free find replace, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'Find & Replace', url: `${SITE_URL}/tools/find-and-replace` }
  ]),
  buildToolArticleSchema({
    title: 'Find & Replace',
    description: 'Search and replace text with regex support.',
    url: `${SITE_URL}/tools/find-and-replace`,
    keywords: 'find and replace, text search, regex replace, bulk replace'
  })
];

export default function FindAndReplaceRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <FindAndReplacePage />
    </>
  );
}
