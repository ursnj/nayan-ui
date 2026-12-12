import { ALL_PLATFORMS } from '@/services/ui/reference-platforms';
import { chartDemos, chartGroups } from './chart-demos';
import { chartDocumentation } from './chart-documentation';

const toSlug = (type: string) => type.replace(/[A-Z]|\d+d/g, (part) => `-${part.toLowerCase()}`);

export const chartEntries = chartGroups.flatMap(({ title: group, demos }) =>
  demos.map(({ title, description, chart }) => {
    const type = chart.config.type;
    const slug = toSlug(type);
    return {
      type,
      slug,
      title,
      description,
      group,
      path: `/charts/${slug}`,
      chart,
      docs: chartDocumentation[type],
      api: `NChart · ${type}`,
      platforms: ALL_PLATFORMS
    };
  })
);

export type ChartEntry = (typeof chartEntries)[number];

export const chartDirectory = chartEntries.map(({ path, title, description, api, platforms }) => ({ path, title, description, api, platforms }));

function format(value: unknown) {
  return JSON.stringify(value, null, 2)
    .replace(/\[\s+(-?\d[\d.,\s]+)\s+\]/g, (_, numbers: string) => `[${numbers.replace(/\s+/g, ' ').trim()}]`);
}

export function chartExampleCode({ title, type, chart }: Pick<ChartEntry, 'title' | 'type' | 'chart'>): string {
  return `import { NChart, type NChartConfig, type NChartData } from 'nayan-ui/charts';
import { NTheme } from 'nayan-ui/components';

const data: NChartData<'${type}'> = ${format(chart.data)};
const config: NChartConfig<'${type}'> = ${format(chart.config)};

export default function Example() {
  return (
    <NTheme surface={{ style: { height: 320 } }}>
      <NChart data={data} config={config} height={320} accessibilityLabel=${JSON.stringify(chart.accessibilityLabel ?? `${title} chart example`)} />
    </NTheme>
  );
}`;
}

export const chartUsageCode = chartExampleCode({ ...chartDemos.bar, type: 'bar' });
