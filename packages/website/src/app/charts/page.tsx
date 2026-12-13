import { ChartIndex, chartOverview } from '@/components/reference/ChartPages';
import JsonLd from '@/components/helpers/JsonLd';
import { chartEntries } from '@/components/reference/chart-reference';
import { CHARTS_NAME, SITE_URL, buildBreadcrumbSchema, buildCollectionSchema, buildPageMetadata } from '@/services/seo';
import { tagsForSection } from '@/services/ui/reference-tags';

export const metadata = buildPageMetadata({
  ...chartOverview,
  path: '/charts',
  keywords: ['NChart', ...tagsForSection('chart').map(({ text }) => text)].join(', ')
});

export default function ChartsPage() {
  return (
    <>
      <JsonLd data={[
        buildBreadcrumbSchema([{ name: 'Home', url: SITE_URL }, { name: CHARTS_NAME, url: `${SITE_URL}/charts` }]),
        buildCollectionSchema({ ...chartOverview, path: '/charts', entries: chartEntries })
      ]} />
      <ChartIndex />
    </>
  );
}
