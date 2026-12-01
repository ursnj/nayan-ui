import JsonPathFinderPage from '@/components/tools/json-tools/JsonPathFinderPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'JSON Path Finder',
  description: 'Query and explore JSON data with path expressions.',
  path: '/tools/json-path-finder',
  keywords: 'json path finder, jsonpath tool, json query, json path tester, json explorer, online jsonpath, free json path finder, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'JSON Path Finder', url: `${SITE_URL}/tools/json-path-finder` }
  ]),
  buildToolArticleSchema({
    title: 'JSON Path Finder',
    description: 'Query and explore JSON data with path expressions.',
    url: `${SITE_URL}/tools/json-path-finder`,
    keywords: 'json path finder, jsonpath, json query, json explorer'
  })
];

export default function JsonPathFinderRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <JsonPathFinderPage />
    </>
  );
}
