import XmlToTsvPage from '@/components/tools/xml-tools/XmlToTsvPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'XML to TSV',
  description: 'Convert XML records to tab-separated values.',
  path: '/tools/xml-to-tsv',
  keywords:
    'xml to tsv, convert xml to tsv, xml to tsv online, xml tsv converter, xml to tab separated, xml records to tsv, free xml to tsv, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'XML to TSV', url: `${SITE_URL}/tools/xml-to-tsv` }
  ]),
  buildToolArticleSchema({
    title: 'XML to TSV',
    description: 'Convert XML records to tab-separated values.',
    url: `${SITE_URL}/tools/xml-to-tsv`,
    keywords: 'xml to tsv, convert xml to tsv, xml tsv converter, xml to tab separated'
  })
];

export default function XmlToTsvRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <XmlToTsvPage />
    </>
  );
}
