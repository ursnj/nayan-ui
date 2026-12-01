import RobotsPage from '@/components/tools/seo-tools/RobotsPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'Robots.txt Generator',
  description: 'Build robots.txt files with user-agent rules, allow/disallow paths, and sitemap directives.',
  path: '/tools/robots-generator',
  keywords:
    'robots.txt generator, search engine crawling, seo tools, robots.txt creator, robots.txt builder, crawl control, search engine optimization, block crawlers, allow crawlers, googlebot rules, free robots.txt tool, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'Robots.txt Generator', url: `${SITE_URL}/tools/robots-generator` }
  ]),
  buildToolArticleSchema({
    title: 'Robots.txt Generator',
    description: 'Build robots.txt files with user-agent rules, allow/disallow paths, and sitemap directives.',
    url: `${SITE_URL}/tools/robots-generator`,
    keywords: 'robots.txt generator, search engine crawling, seo tools, robots.txt creator'
  })
];

export default function RobotsRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <RobotsPage />
    </>
  );
}
