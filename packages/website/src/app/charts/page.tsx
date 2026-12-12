import { ChartIndex, chartOverview } from '@/components/reference/ChartPages';
import JsonLd from '@/components/helpers/JsonLd';
import { chartEntries } from '@/components/reference/chart-reference';
import { CHARTS_NAME, SITE_URL, buildBreadcrumbSchema, buildCollectionSchema, buildPageMetadata } from '@/services/seo';

export const metadata = buildPageMetadata({
  ...chartOverview,
  title: `${CHARTS_NAME} for React and React Native`,
  path: '/charts',
  keywords: 'NChart, React charts, React Native charts, TypeScript, data visualization'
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
