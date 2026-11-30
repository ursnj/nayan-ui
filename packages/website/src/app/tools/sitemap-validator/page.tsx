import SitemapValidatorPage from '@/components/tools/seo-tools/SitemapValidatorPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'Sitemap Validator',
  description: 'Validate XML sitemaps for correct structure, URLs, and SEO compliance.',
  path: '/tools/sitemap-validator',
  keywords:
    'sitemap validator, xml sitemap validator, validate sitemap, sitemap checker, sitemap tester, sitemap verification, xml validation, seo sitemap check, sitemap analysis, free sitemap validator, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'Sitemap Validator', url: `${SITE_URL}/tools/sitemap-validator` }
  ]),
  buildToolArticleSchema({
    title: 'Sitemap Validator',
    description: 'Validate XML sitemaps for correct structure, URLs, and SEO compliance.',
    url: `${SITE_URL}/tools/sitemap-validator`,
    keywords: 'sitemap validator, xml sitemap validator, validate sitemap, sitemap checker'
  })
];

export default function SitemapValidatorRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <SitemapValidatorPage />
    </>
  );
}
