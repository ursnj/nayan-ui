'use client';

import { useRef, useState } from 'react';
import { NTheme } from 'nayan-ui/components';
import Sidebar from '@/components/helpers/Sidebar';
import { CircleCheck, Palette, X } from '@/design/Icons';
import { CARD } from '@/design/system';
import DashboardWidgets, { BudgetTracker, sampleActivity, type ActivityKind } from './DashboardWidgets';
import Overview from './Overview';
import { ProjectForm, ProjectsTable, sampleProjects } from './Projects';
import { dashboardThemes, themeStyle, type DashboardTheme } from './themes';

const sections = [
  ['Overview', '#overview'],
  ['Projects', '#projects'],
  ['Widgets', '#widgets'],
  ['New project', '#project-form'],
  ['Budget', '#budget']
];

export default function Dashboard() {
  const [theme, setTheme] = useState<DashboardTheme>(dashboardThemes[0]);
  const [projects, setProjects] = useState(sampleProjects);
  const [activity, setActivity] = useState(sampleActivity);
  const nextId = useRef(sampleProjects.length + 1);
  const [notice, setNotice] = useState<{ message: string; count: number }>();

  function notify(message: string) {
    setNotice((previous) => ({ message, count: (previous?.count ?? 0) + 1 }));
  }

  function logActivity(kind: ActivityKind, title: string, action: string) {
    setActivity((previous) => [{ id: previous[0].id + 1, kind, title, action }, ...previous]);
  }

  return (
    <NTheme theme={theme.mode} colors={theme.colors} surface={false}>
      <div
        data-dashboard-theme={theme.id}
        style={themeStyle(theme)}
        className="bg-background text-foreground [--chart-secondary:color-mix(in_srgb,var(--accent)_45%,var(--surface-tertiary))]"
      >
        <Sidebar beforeTitle={<h1 className="sr-only">Dashboard</h1>}>
          <div className="space-y-5 pb-9">
            <div
              className={`${CARD} sticky top-[calc(var(--site-header-height)+0.5rem)] z-10 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 rounded-xl px-3 py-2 shadow-sm sm:px-4`}
            >
              <nav aria-label="Dashboard sections" className="flex flex-wrap gap-0.5 sm:gap-1">
                {sections.map(([label, href]) => (
                  <a
                    key={href}
                    href={href}
                    className="rounded-md px-2 py-2 text-xs font-semibold text-muted hover:bg-surface-secondary hover:text-foreground sm:px-2.5"
                  >
                    {label}
                  </a>
                ))}
              </nav>
              <label className="flex items-center gap-2 text-xs font-medium text-muted">
                <Palette aria-hidden className="size-4" /> Theme
                <span className="relative">
                  <i
                    aria-hidden
                    className="pointer-events-none absolute top-1/2 left-2 size-2.5 -translate-y-1/2 rounded-full ring-1 ring-border"
                    style={{ backgroundColor: theme.swatch }}
                  />
                  <select
                    name="dashboard-theme"
                    value={theme.id}
                    onChange={(event) => {
                      const nextTheme = dashboardThemes.find(({ id }) => id === event.target.value);
                      if (nextTheme) setTheme(nextTheme);
                    }}
                    className="min-h-8 cursor-pointer rounded-md border border-border bg-field-background pr-2 pl-6 text-field-foreground hover:border-separator"
                  >
                    {dashboardThemes.map(({ id, label }) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </span>
              </label>
            </div>
            <Overview projects={projects} />
            <ProjectsTable
              projects={projects}
              onStatusChange={(project, status) => {
                setProjects((existing) => existing.map((item) => (item.id === project.id ? { ...item, status } : item)));
                logActivity('project', project.name, `Status changed to ${status.toLowerCase()}`);
                notify(`Updated “${project.name}”.`);
              }}
            />
            <DashboardWidgets
              projects={projects}
              activity={activity}
              onMilestoneToggle={(title, checked) => logActivity('milestone', title, checked ? 'Milestone completed' : 'Milestone reopened')}
            />
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <ProjectForm
                onCreate={(project) => {
                  const newProject = { ...project, id: nextId.current++ };
                  setProjects((existing) =>
                    [newProject, ...existing].sort((first, second) => Number(Boolean(second.pinned)) - Number(Boolean(first.pinned)))
                  );
                  logActivity('project', project.name, 'Project added');
                  notify(`Created “${project.name}”.`);
                }}
              />
              <BudgetTracker projects={projects} />
            </div>
          </div>
        </Sidebar>
        <div aria-live="polite" className="pointer-events-none fixed right-4 bottom-4 left-4 z-30 flex justify-end sm:right-6">
          {notice && (
            <div
              key={notice.count}
              className="pointer-events-auto flex max-w-full items-center gap-3 rounded-xl border border-border bg-overlay px-4 py-3 text-sm text-overlay-foreground shadow-lg"
            >
              <CircleCheck aria-hidden className="size-5 shrink-0 text-accent" />
              <span className="wrap-anywhere">{notice.message}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setNotice(undefined)}
                className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-muted hover:bg-surface-secondary"
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </NTheme>
  );
}
