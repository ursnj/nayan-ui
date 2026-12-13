import { notFound } from 'next/navigation';
import JsonLd from '@/components/helpers/JsonLd';
import { ChartPage } from '@/components/reference/ChartPages';
import { chartEntries } from '@/components/reference/chart-reference';
import { CHARTS_NAME, SITE_URL, buildBreadcrumbSchema, buildPageMetadata, buildTechArticleSchema, platformPageTitle } from '@/services/seo';
import { tagsForReference } from '@/services/ui/reference-tags';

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
  const entry = await getChart(props);
  return buildPageMetadata({ ...chartSeo(entry), path: entry.path });
}

function chartSeo({ title, docs, path, type }: Awaited<ReturnType<typeof getChart>>) {
  const searchTitle = type === 'ecdf' ? 'ECDF Chart' : title;
  return {
    title: `${platformPageTitle(searchTitle)} · ${CHARTS_NAME}`,
    description: `${docs.purpose} See supported attributes, data and configuration fields, and an interactive NChart demo.`,
    keywords: tagsForReference(path).map(({ text }) => text).join(', ')
  };
}

export default async function ChartTypePage(props: Props) {
  const entry = await getChart(props);
  const charts = { name: CHARTS_NAME, url: `${SITE_URL}/charts` };
  const url = SITE_URL + entry.path;
  return (
    <>
      <JsonLd data={[
        buildBreadcrumbSchema([{ name: 'Home', url: SITE_URL }, charts, { name: entry.title, url }]),
        buildTechArticleSchema({
          ...chartSeo(entry),
          url,
          about: { '@type': 'Thing', name: `NChart ${entry.type}` },
          isPartOf: charts,
          sections: ['Live examples', 'Attributes', 'Data format', 'Configuration', 'Reading the chart', 'Practical example', 'Related charts', 'Tags']
        })
      ]} />
      <ChartPage entry={entry} />
    </>
  );
}
