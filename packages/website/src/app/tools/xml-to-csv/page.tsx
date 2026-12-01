import XmlToCsvPage from '@/components/tools/xml-tools/XmlToCsvPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'XML to CSV',
  description: 'Convert XML records to CSV format for spreadsheets.',
  path: '/tools/xml-to-csv',
  keywords:
    'xml to csv, convert xml to csv, xml to csv online, xml csv converter, xml to spreadsheet, xml records to csv, export xml as csv, free xml to csv, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'XML to CSV', url: `${SITE_URL}/tools/xml-to-csv` }
  ]),
  buildToolArticleSchema({
    title: 'XML to CSV',
    description: 'Convert XML records to CSV format for spreadsheets.',
    url: `${SITE_URL}/tools/xml-to-csv`,
    keywords: 'xml to csv, convert xml to csv, xml csv converter, xml to spreadsheet'
  })
];

export default function XmlToCsvRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <XmlToCsvPage />
    </>
  );
}
