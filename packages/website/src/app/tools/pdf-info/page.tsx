import PdfInfoPage from '@/components/tools/pdf-tools/PdfInfoPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'PDF Info',
  description: "Check a PDF's page count, file size, version, encryption status, and word count.",
  path: '/tools/pdf-info',
  keywords:
    'pdf info, pdf stats, pdf page count, check pdf properties, pdf file analyzer, pdf version checker, is pdf encrypted, pdf word count, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'PDF Info', url: `${SITE_URL}/tools/pdf-info` }
  ]),
  buildToolArticleSchema({
    title: 'PDF Info',
    description: "Check a PDF's page count, file size, version, encryption status, and word count.",
    url: `${SITE_URL}/tools/pdf-info`,
    keywords: 'pdf info, pdf stats, pdf page count, pdf file analyzer'
  })
];

export default function PdfInfoRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <PdfInfoPage />
    </>
  );
}
