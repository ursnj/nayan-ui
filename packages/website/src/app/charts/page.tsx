import { ChartIndex, chartOverview } from '@/components/reference/ChartPages';
import { buildPageMetadata } from '@/services/seo';

export const metadata = buildPageMetadata({ ...chartOverview, path: '/charts' });

export default function ChartsPage() {
  return <ChartIndex />;
}
