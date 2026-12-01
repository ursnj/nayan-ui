import OrganizePdfPage from '@/components/tools/pdf-tools/OrganizePdfPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'Organize PDF',
  description: 'Reorder, delete, and rearrange PDF pages.',
  path: '/tools/organize-pdf',
  keywords:
    'organize pdf, reorder pdf pages, delete pdf pages, rearrange pdf, pdf page organizer, sort pdf pages, move pdf pages, remove pages from pdf, pdf page manager, drag and drop pdf, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'Organize PDF', url: `${SITE_URL}/tools/organize-pdf` }
  ]),
  buildToolArticleSchema({
    title: 'Organize PDF',
    description: 'Reorder, delete, and rearrange PDF pages.',
    url: `${SITE_URL}/tools/organize-pdf`,
    keywords: 'organize pdf, reorder pdf pages, delete pdf pages, rearrange pdf, pdf manager'
  })
];

export default function OrganizePdfRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <OrganizePdfPage />
    </>
  );
}
