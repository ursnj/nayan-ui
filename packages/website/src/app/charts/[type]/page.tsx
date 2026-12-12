import { notFound } from 'next/navigation';
import { ChartPage } from '@/components/reference/ChartPages';
import { chartEntries } from '@/components/reference/chart-reference';
import { buildPageMetadata } from '@/services/seo';

export const dynamicParams = false;

type Props = { params: Promise<{ type: string }> };

export function generateStaticParams() {
  return chartEntries.map(({ slug }) => ({ type: slug }));
}

async function getChart({ params }: Props) {
  const { type } = await params;
  return chartEntries.find(({ slug }) => slug === type) ?? notFound();
}

export async function generateMetadata(props: Props) {
  const { title, description, path } = await getChart(props);
  return buildPageMetadata({ title: `${title} chart`, description, path });
}

export default async function ChartTypePage(props: Props) {
  return <ChartPage entry={await getChart(props)} />;
}
