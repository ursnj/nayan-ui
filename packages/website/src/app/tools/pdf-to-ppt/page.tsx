import PdfToPptPage from '@/components/tools/pdf-tools/PdfToPptPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'PDF to PowerPoint',
  description: 'Convert PDF files to PowerPoint (PPTX) presentations.',
  path: '/tools/pdf-to-ppt',
  keywords:
    'pdf to ppt, pdf to pptx, convert pdf to powerpoint, pdf to powerpoint online, free pdf to ppt, pdf to slides, pdf to presentation, pdf to microsoft powerpoint, extract slides from pdf, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'PDF to PowerPoint', url: `${SITE_URL}/tools/pdf-to-ppt` }
  ]),
  buildToolArticleSchema({
    title: 'PDF to PowerPoint',
    description: 'Convert PDF files to PowerPoint (PPTX) presentations.',
    url: `${SITE_URL}/tools/pdf-to-ppt`,
    keywords: 'pdf to ppt, pdf to pptx, pdf to powerpoint, pdf to slides, pdf to presentation'
  })
];

export default function PdfToPptRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <PdfToPptPage />
    </>
  );
}
