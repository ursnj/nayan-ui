import MergePdfPage from '@/components/tools/pdf-tools/MergePdfPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'Merge PDF',
  description: 'Combine multiple PDF files into a single document.',
  path: '/tools/merge-pdf',
  keywords:
    'merge pdf, combine pdf, join pdf, pdf merger, merge pdf online, free pdf merger, concatenate pdf, merge multiple pdfs, pdf combiner, merge pdf files free, combine pdf pages, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'Merge PDF', url: `${SITE_URL}/tools/merge-pdf` }
  ]),
  buildToolArticleSchema({
    title: 'Merge PDF',
    description: 'Combine multiple PDF files into a single document.',
    url: `${SITE_URL}/tools/merge-pdf`,
    keywords: 'merge pdf, combine pdf, join pdf, pdf merger, concatenate pdf'
  })
];

export default function MergePdfRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <MergePdfPage />
    </>
  );
}
