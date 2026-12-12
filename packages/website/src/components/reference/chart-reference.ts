import type { NChartDataProps } from 'nayan-ui/charts';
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

function exampleData(chart: NChartDataProps) {
  if (chart.config.type === 'contour') {
    return { grid: [[0, 1, 0], [1, 4, 1], [0, 1, 0]], series: [{ name: 'Level 2', level: 2 }] };
  }
  if (chart.config.type === 'surface3d') {
    return [{ name: 'Height', x: [-1, 0, 1], y: [-1, 0, 1], z: [0, 1, 0, 1, 2, 1, 0, 1, 0] }];
  }
  if (chart.config.type === 'heatmap') {
    return [{ name: 'Temperature', points: [[0, 0, 18], [1, 0, 21], [0, 1, 24], [1, 1, 30]] }];
  }
  return 'series' in chart.data
    ? chart.data
    : chart.data.map((series) => ({
        ...series,
        ...('points' in series && { points: series.points.slice(0, 8) }),
        ...('errors' in series && { errors: series.errors.slice(0, 8) }),
        ...('values' in series && { values: series.values.slice(0, 12) })
      }));
}

function format(value: unknown) {
  return JSON.stringify(value, (_key, item: unknown) => (typeof item === 'number' ? Number(item.toFixed(4)) : item), 2)
    .replace(/\[\s+(-?\d[\d.,\s]+)\s+\]/g, (_, numbers: string) => `[${numbers.replace(/\s+/g, ' ').trim()}]`);
}

export function chartExampleCode({ title, type, chart }: Pick<ChartEntry, 'title' | 'type' | 'chart'>): string {
  return `import { NChart, type NChartConfig, type NChartData } from 'nayan-ui/charts';
import { NTheme } from 'nayan-ui/components';

const data: NChartData<'${type}'> = ${format(exampleData(chart))};
const config: NChartConfig<'${type}'> = ${format(chart.config)};

export function Example() {
  return (
    <NTheme surface={{ style: { height: 320 } }}>
      <NChart data={data} config={config} height={320} accessibilityLabel=${JSON.stringify(`${title} chart example`)} />
    </NTheme>
  );
}`;
}

export const chartUsageCode = chartExampleCode({ ...chartDemos.bar, type: 'bar' });
