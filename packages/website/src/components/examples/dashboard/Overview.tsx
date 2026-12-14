import { useState } from 'react';
import { NChart } from 'nayan-ui/charts';
import { NLoading, NTheme } from 'nayan-ui/components';
import { ArrowUpRight, BarChart3, CalendarDays, CircleCheck, Layers, Users } from '@/design/Icons';
import { CARD } from '@/design/system';
import { projectStatusColors, projectStatuses, type Project, type ProjectStatus } from './Projects';

const periods = [
  {
    label: '7 days',
    visits: '8,420',
    members: '148',
    changes: ['9.2%', '4.1%'],
    points: [
      { label: 'Mon', current: 39, previous: 33 },
      { label: 'Tue', current: 58, previous: 40 },
      { label: 'Wed', current: 46, previous: 52 },
      { label: 'Thu', current: 76, previous: 55 },
      { label: 'Fri', current: 65, previous: 47 },
      { label: 'Sat', current: 85, previous: 64 },
      { label: 'Sun', current: 92, previous: 72 }
    ]
  },
  {
    label: '30 days',
    visits: '28,490',
    members: '1,284',
    changes: ['12.8%', '8.2%'],
    points: [
      { label: 'Week 1', current: 43, previous: 30 },
      { label: 'Week 2', current: 58, previous: 44 },
      { label: 'Week 3', current: 66, previous: 52 },
      { label: 'Week 4', current: 89, previous: 62 }
    ]
  },
  {
    label: '90 days',
    visits: '86,310',
    members: '3,048',
    changes: ['17.1%', '11.4%'],
    points: [
      { label: 'Month 1', current: 45, previous: 36 },
      { label: 'Month 2', current: 70, previous: 58 },
      { label: 'Month 3', current: 94, previous: 73 }
    ]
  }
];

const chartSize = 144;

function ProjectStatusChart({ counts, total }: { counts: Record<ProjectStatus, number>; total: number }) {
  const [chartStatus, setChartStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const data = projectStatuses.map((name) => ({ name, value: counts[name], color: projectStatusColors[name] }));

  return (
    <figure className={`${CARD} flex min-w-0 flex-col p-4 sm:p-5`}>
      <figcaption>
        <h3 className="font-semibold">Project status</h3>
        <p className="mt-1 text-xs text-muted">{counts.Complete} of {total} complete</p>
      </figcaption>
      <div className="my-auto flex flex-wrap items-center gap-4 pt-3 lg:flex-col lg:items-stretch xl:flex-row xl:items-center">
        <div aria-hidden className="relative mx-auto grid size-36 shrink-0 place-items-center overflow-hidden">
          {chartStatus !== 'error' && (
            <NTheme
              toasts={false}
              safeArea={false}
              surface={{
                style: { width: chartSize, height: chartSize },
                onReady: () => setChartStatus('ready'),
                onError: () => setChartStatus('error')
              }}
            >
              <NChart data={data} config={{ type: 'donut', showLegend: false }} width={chartSize} height={chartSize} />
            </NTheme>
          )}
          {chartStatus === 'loading' && (
            <div className="absolute inset-0 grid place-items-center bg-surface">
              <NLoading size="small" fill={false} />
            </div>
          )}
          {chartStatus === 'error' && (
            <span className="grid size-24 place-items-center rounded-full bg-surface-secondary text-2xl font-semibold tabular-nums">
              {total}
            </span>
          )}
        </div>
        <ul className="min-w-28 flex-1 space-y-2.5">
          {data.map(({ name, value, color }) => (
            <li key={name} className="flex items-center gap-2 text-xs">
              <span aria-hidden className="size-2.5 rounded-sm" style={{ backgroundColor: `var(--${color})` }} />
              <span className="text-muted">{name}</span>
              <strong className="ml-auto tabular-nums">{value}</strong>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}

export default function Overview({ projects }: { projects: Project[] }) {
  const [period, setPeriod] = useState(periods[1]);
  const statusCounts = { 'In progress': 0, 'In review': 0, Complete: 0 };
  for (const { status } of projects) statusCounts[status]++;
  const completion = projects.length ? Math.round((statusCounts.Complete / projects.length) * 100) : 0;
  const metrics = [
    { label: 'Page visits', value: period.visits, change: period.changes[0], icon: BarChart3 },
    { label: 'New members', value: period.members, change: period.changes[1], icon: Users },
    { label: 'Project completion', value: `${completion}%`, icon: CircleCheck },
    { label: 'Total projects', value: String(projects.length), icon: Layers }
  ];

  return (
    <section id="overview" aria-labelledby="overview-title" className="space-y-4 scroll-mt-[9rem]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="overview-title" className="text-xl font-semibold tracking-tight">
          Performance overview
        </h2>
        <fieldset className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface p-1 text-xs font-medium text-muted">
          <legend className="sr-only">Reporting period</legend>
          <CalendarDays aria-hidden className="mx-1 size-4" />
          {periods.map((option) => (
            <label key={option.label} className="cursor-pointer">
              <input
                type="radio"
                name="reporting-period"
                value={option.label}
                className="peer sr-only"
                checked={period === option}
                onChange={() => setPeriod(option)}
              />
              <span className="block rounded-md px-2.5 py-1.5 peer-checked:bg-surface-tertiary peer-checked:text-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-focus">
                {option.label}
              </span>
            </label>
          ))}
        </fieldset>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map(({ label, value, change, icon: Icon }) => (
          <article key={label} className={`${CARD} min-w-0 p-3 sm:p-4`}>
            <div className="mb-3 flex items-center gap-2 text-xs font-medium text-muted sm:text-sm">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent">
                <Icon aria-hidden className="size-4" />
              </span>
              <h3>{label}</h3>
            </div>
            <p className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{value}</p>
            {change && (
              <p className="mt-2 flex items-center gap-1 text-xs text-muted">
                <ArrowUpRight aria-hidden className="size-3.5 text-accent" /> +{change} vs prior period
              </p>
            )}
          </article>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <figure className={`${CARD} min-w-0 p-4 sm:p-5`}>
          <figcaption className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold">Engagement</h3>
              <p className="mt-1 text-xs text-muted">Activity score by reporting interval</p>
            </div>
            <div className="flex gap-3 text-xs text-muted">
              <span className="flex items-center gap-1.5">
                <i className="size-2 rounded-full bg-accent" /> Current
              </span>
              <span className="flex items-center gap-1.5">
                <i className="size-2 rounded-full bg-(--chart-secondary)" /> Prior
              </span>
            </div>
          </figcaption>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
            <div aria-hidden className="flex h-44 flex-col justify-between text-[10px] tabular-nums text-muted">
              <span>100</span>
              <span>75</span>
              <span>50</span>
              <span>25</span>
              <span>0</span>
            </div>
            <ul
              className="relative grid gap-2 sm:gap-4"
              style={{ gridTemplateColumns: `repeat(${period.points.length}, minmax(0, 1fr))` }}
              aria-label={`Engagement for the last ${period.label}`}
            >
              <li aria-hidden className="pointer-events-none absolute inset-x-0 top-2 grid h-40 content-between">
                {Array.from({ length: 5 }, (_, index) => (
                  <span key={index} className="border-t border-border" />
                ))}
              </li>
              {period.points.map(({ label, current, previous }) => (
                <li key={label} className="group relative min-w-0 text-center">
                  <span className="sr-only">
                    {label}, current score {current}, prior score {previous}
                  </span>
                  <div aria-hidden className="mx-auto mt-2 flex h-40 max-w-20 items-end justify-center gap-1 px-0.5 sm:px-2">
                    <span style={{ height: `${current}%` }} className="w-1/2 rounded-t-md bg-accent" />
                    <span style={{ height: `${previous}%` }} className="w-1/2 rounded-t-md bg-(--chart-secondary)" />
                  </div>
                  <span aria-hidden className="mt-2 block text-[10px] text-muted sm:text-xs">
                    {label}
                  </span>
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 top-0 mx-auto hidden w-max rounded-md border border-border bg-overlay px-2 py-1 text-xs text-overlay-foreground shadow-sm group-hover:block"
                  >
                    {current} / {previous}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </figure>
        <ProjectStatusChart counts={statusCounts} total={projects.length} />
      </div>
    </section>
  );
}
