import Link from 'next/link';
import Code from '@/components/helpers/Code';
import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import { DocsIntro } from '@/design/Primitives';
import { BODY, BUTTON_SMALL } from '@/design/system';
import ChartPreview from './ChartPreview';
import PlatformPills from './PlatformPills';
import ReferenceDirectory from './ReferenceDirectory';
import { chartDirectory, chartEntries, chartExampleCode, chartUsageCode, type ChartEntry } from './chart-reference';

export const chartOverview = {
  title: 'Nayan Charts',
  description: 'Explore the chart types supported by NChart and learn how to supply typed data and configuration.'
};

function navigation(currentPath?: string) {
  return {
    title: chartOverview.title,
    href: '/charts',
    currentPath,
    items: [
      { title: 'Charts overview', description: chartOverview.description, link: '/charts' },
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
  return (
    <Sidebar title={entry.title} beforeTitle={<PlatformPills platforms={entry.platforms} />} reference={navigation(entry.path)}>
      <DocsIntro lead={entry.docs.purpose} />
      <SubHeader title="Demo" description={entry.description}>
        <ChartPreview key={entry.type} chart={entry.chart} />
      </SubHeader>
      <SubHeader title="Data format">
        <p className={BODY}>{entry.docs.data}</p>
      </SubHeader>
      <SubHeader title="Configuration">
        <p className={BODY}>{entry.docs.config}</p>
      </SubHeader>
      <SubHeader title="Example">
        <Code code={chartExampleCode(entry)} filename="ChartExample.tsx" language="tsx" />
      </SubHeader>
      <SubHeader title="Reading the chart">
        <p className={BODY}>{entry.docs.notes}</p>
      </SubHeader>
      <Link href="/components/chart" className={BUTTON_SMALL}>Shared NChart API</Link>
    </Sidebar>
  );
}
