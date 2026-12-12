import Link from 'next/link';
import Code from '@/components/helpers/Code';
import LiveExample from '@/components/helpers/LiveExample';
import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import { DocsIntro } from '@/design/Primitives';
import { BODY, BUTTON_SMALL } from '@/design/system';
import { CHARTS_NAME, platformPageTitle } from '@/services/seo';
import attributeReference from '@/services/ui/component-attributes.json';
import { referenceTopics, tagsForReference } from '@/services/ui/reference-tags';
import ChartPreview from './ChartPreview';
import { AttributeTable } from './ComponentAttributes';
import PlatformPills from './PlatformPills';
import ReferenceDirectory from './ReferenceDirectory';
import { chartApplications } from './chart-documentation';
import { chartDirectory, chartEntries, chartExampleCode, chartUsageCode, type ChartEntry } from './chart-reference';

export const chartOverview = {
  title: platformPageTitle(CHARTS_NAME),
  description: `Explore ${chartEntries.length} themed chart types for React and React Native, with live demos and typed NChart examples.`
};

function navigation(currentPath?: string) {
  return {
    title: CHARTS_NAME,
    href: '/charts',
    currentPath,
    items: [
      { title: 'Overview', description: chartOverview.description, link: '/charts' },
      { title: 'Installation', description: 'Install nayan-ui and set up the renderer.', link: '/charts#installation' },
      { title: 'Usage', description: 'Add a chart with typed data and config.', link: '/charts#usage' },
      { title: 'Components', description: 'Browse the component and hook catalog.', link: '/components' },
      ...[...new Set(chartEntries.map(({ group }) => group))].flatMap((group) => [
        { title: group, description: '', link: '', isHeading: true },
        ...chartEntries.filter((entry) => entry.group === group).map(({ title, description, path }) => ({ title, description, link: path }))
      ])
    ]
  };
}

export function ChartIndex() {
  return (
    <Sidebar title={chartOverview.title} reference={navigation()}>
      <DocsIntro lead={chartOverview.description} />
      <SubHeader title="Choosing a chart">
        <p className={BODY}>
          Use a line, step, or area chart for observations ordered by time. Grouped bars compare values across categories, while stacked bars show contributions to a total. Use a histogram, box plot, or cumulative distribution to show how a sample is spread.
        </p>
        <p className={BODY}>
          Heatmaps and contours show a value across two coordinates. Pie and donut charts summarize shares of a total, while candlesticks show trading ranges by period. Use a 3D chart when a third coordinate carries information the reader needs to inspect.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/tags/data-visualization" className={BUTTON_SMALL}>Browse chart topics</Link>
          <Link href="/tags/react-charts" className={BUTTON_SMALL}>React charts</Link>
          <Link href="/tags/react-native-charts" className={BUTTON_SMALL}>React Native charts</Link>
        </div>
      </SubHeader>
      <SubHeader title="Chart topics">
        <TagsList tags={referenceTopics.filter(({ group }) => group === 'chart')} />
      </SubHeader>
      <SubHeader title="Chart types" action={<Link href="/modules/charts" className={BUTTON_SMALL}>Chart module</Link>}>
        <ReferenceDirectory kind="charts" items={chartDirectory} />
      </SubHeader>
      <SubHeader title="Installation">
        <Code code="bun add nayan-ui" filename="Terminal" language="bash" />
        <div className="mt-3 flex flex-wrap gap-3">
          <Link href="/react/installation" className={BUTTON_SMALL}>React setup</Link>
          <Link href="/react-native/installation" className={BUTTON_SMALL}>React Native setup</Link>
        </div>
      </SubHeader>
      <SubHeader title="Usage">
        <p className={BODY}>
          Import NChart from nayan-ui/charts and place it inside NTheme or ComponentsRoot. Set config.type to select the data shape and rendering options.
          Use NChartData and NChartConfig with that type when defining data and configuration outside JSX.
        </p>
        <Code code={chartUsageCode} filename="OrdersChart.tsx" language="tsx" />
        <p className={BODY}>
          Leave width unset to fit the available space, and give the chart a height in logical pixels. The chart follows the active NTheme palette.
          A series can use a semantic color such as accent or success, and accessibilityLabel can summarize the data and its main takeaway.
        </p>
        <Link href="/components/chart" className={BUTTON_SMALL}>NChart component API</Link>
      </SubHeader>
    </Sidebar>
  );
}

export function ChartPage({ entry }: { entry: ChartEntry }) {
  const [application, related] = chartApplications[entry.type];
  const { props, config, data } = attributeReference.charts[entry.type];
  return (
    <Sidebar title={entry.title} beforeTitle={<PlatformPills platforms={entry.platforms} />} reference={navigation(entry.path)}>
      <DocsIntro lead={entry.docs.purpose} />
      <SubHeader title="Live examples" id="demo" description={entry.description}>
        <LiveExample
          key={entry.type}
          codeAnchor="usage"
          previewPath={entry.path}
          examples={[{
            title: entry.title,
            source: chartExampleCode(entry),
            render: <ChartPreview chart={entry.chart} />,
            host: true
          }]}
        />
      </SubHeader>
      <SubHeader title="Attributes" description="Pass the chart data and configuration to NChart. These props work with React and React Native.">
        <AttributeTable rows={props} label={`${entry.title} NChart attributes`} showPresence />
      </SubHeader>
      <SubHeader title="Data format" description={entry.docs.data}>
        <AttributeTable rows={data} label={`${entry.title} data fields`} showPresence />
      </SubHeader>
      <SubHeader title="Configuration" description={entry.docs.config}>
        <AttributeTable rows={config} label={`${entry.title} configuration fields`} showPresence />
      </SubHeader>
      <SubHeader title="Reading the chart">
        <p className={BODY}>{entry.docs.notes}</p>
      </SubHeader>
      <SubHeader title="Practical example">
        <p className={BODY}>{application}</p>
      </SubHeader>
      <SubHeader title="Related charts">
        <nav className="flex flex-wrap gap-2" aria-label="Related charts">
          {chartEntries.filter(({ type }) => related.some((candidate) => candidate === type)).map(({ title, path }) => (
            <Link key={path} href={path} className={BUTTON_SMALL}>{title}</Link>
          ))}
          <Link href="/components/chart" className={BUTTON_SMALL}>Shared NChart API</Link>
        </nav>
      </SubHeader>
      <SubHeader title="Tags">
        <TagsList tags={tagsForReference(entry.path)} />
      </SubHeader>
    </Sidebar>
  );
}
