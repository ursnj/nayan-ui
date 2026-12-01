import PdfToWordPage from '@/components/tools/pdf-tools/PdfToWordPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'PDF to Word',
  description: 'Convert PDF files to editable Word (DOCX) documents.',
  path: '/tools/pdf-to-word',
  keywords:
    'pdf to word, pdf to docx, convert pdf to word, pdf to word online, free pdf to word, pdf to word converter, pdf to editable word, extract text from pdf, pdf to doc, pdf to microsoft word, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'PDF to Word', url: `${SITE_URL}/tools/pdf-to-word` }
  ]),
  buildToolArticleSchema({
    title: 'PDF to Word',
    description: 'Convert PDF files to editable Word (DOCX) documents.',
    url: `${SITE_URL}/tools/pdf-to-word`,
    keywords: 'pdf to word, pdf to docx, convert pdf to word, pdf to editable word, pdf to doc'
  })
];

export default function PdfToWordRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <PdfToWordPage />
    </>
  );
}
