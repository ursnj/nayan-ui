import XmlToExcelPage from '@/components/tools/xml-tools/XmlToExcelPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'XML to Excel',
  description: 'Convert XML data to Excel (XLSX) spreadsheets.',
  path: '/tools/xml-to-excel',
  keywords:
    'xml to excel, convert xml to excel, xml to xlsx, xml to excel online, xml excel converter, xml to spreadsheet, free xml to excel, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'XML to Excel', url: `${SITE_URL}/tools/xml-to-excel` }
  ]),
  buildToolArticleSchema({
    title: 'XML to Excel',
    description: 'Convert XML data to Excel (XLSX) spreadsheets.',
    url: `${SITE_URL}/tools/xml-to-excel`,
    keywords: 'xml to excel, convert xml to excel, xml to xlsx, xml excel converter'
  })
];

export default function XmlToExcelRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <XmlToExcelPage />
    </>
  );
}
