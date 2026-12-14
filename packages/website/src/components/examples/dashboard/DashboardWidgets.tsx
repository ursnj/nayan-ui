import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { NAlert, NButton, NCheck, NInput, NProgress, NSelect } from 'nayan-ui/components';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock, FolderOpen, Inbox, ListChecks } from '@/design/Icons';
import { BUTTON_SMALL, CARD } from '@/design/system';
import { fieldClass, formatBudget, sampleProjects, StatusBadge, type Project } from './Projects';

export type ActivityKind = 'project' | 'milestone';

export type DashboardActivity = {
  id: number;
  kind: ActivityKind;
  title: string;
  action: string;
};

export const sampleActivity: DashboardActivity[] = [
  { id: 3, kind: 'project', title: 'Launch checklist', action: 'Project added' },
  { id: 2, kind: 'project', title: 'Component audit', action: 'Project marked complete' },
  { id: 1, kind: 'milestone', title: 'Assign reviewers', action: 'Milestone completed' }
];

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const monthFormat = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' });
const calendarDate = (year: number, month: number, day: number) => new Date(Date.UTC(year, month, day));
const dateKey = (date: Date) => date.toISOString().slice(0, 10);
const dayOffsets: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
const calendarNavClass =
  'grid size-8 shrink-0 cursor-pointer place-items-center rounded-md border border-border text-muted hover:bg-surface-secondary hover:text-foreground';
const widgetCard = `${CARD} min-w-0 p-4 sm:p-5`;
const progressClass =
  'block h-2 w-full appearance-none overflow-hidden rounded-full bg-surface-tertiary [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-surface-tertiary [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-accent';

function ProjectCalendar({ projects }: { projects: Project[] }) {
  const [selected, setSelected] = useState(() => new Date(sampleProjects[0].date));
  const grid = useRef<HTMLDivElement>(null);
  const focusDay = useRef(false);
  const year = selected.getUTCFullYear();
  const month = selected.getUTCMonth();
  const firstDay = calendarDate(year, month, 1).getUTCDay();
  const days = calendarDate(year, month + 1, 0).getUTCDate();
  const selectedDay = selected.getUTCDate();
  const selectedDateKey = dateKey(selected);
  const datesWithProjects = new Set(projects.map(({ date }) => date));
  const scheduled = projects.filter(({ date }) => date === selectedDateKey);

  useEffect(() => {
    if (focusDay.current) {
      focusDay.current = false;
      grid.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.focus();
    }
  }, [selected]);

  function moveDay(event: KeyboardEvent<HTMLButtonElement>) {
    const offset = dayOffsets[event.key];
    if (offset === undefined) return;
    event.preventDefault();
    focusDay.current = true;
    setSelected(calendarDate(year, month, selectedDay + offset));
  }

  return (
    <section aria-labelledby="calendar-title" className={widgetCard}>
      <h3 id="calendar-title" className="flex items-center gap-2 font-semibold">
        <CalendarDays aria-hidden className="size-4 text-accent" /> Project calendar
      </h3>
      <div className="mt-4 flex items-center justify-between gap-2">
        <button type="button" className={calendarNavClass} aria-label="Previous month" onClick={() => setSelected(calendarDate(year, month - 1, 1))}>
          <ChevronLeft aria-hidden className="size-4" />
        </button>
        <p id="calendar-month" aria-live="polite" className="text-sm font-medium">
          {monthFormat.format(selected)}
        </p>
        <button type="button" className={calendarNavClass} aria-label="Next month" onClick={() => setSelected(calendarDate(year, month + 1, 1))}>
          <ChevronRight aria-hidden className="size-4" />
        </button>
      </div>
      <div ref={grid} role="group" aria-labelledby="calendar-month" className="mt-3 grid grid-cols-7 gap-1 text-center text-xs">
        {weekdays.map((weekday) => (
          <span key={weekday} aria-hidden className="py-1 font-medium text-muted">
            {weekday}
          </span>
        ))}
        {Array.from({ length: 42 }, (_, index) => {
          const day = index - firstDay + 1;
          if (day < 1 || day > days) return <span key={index} aria-hidden />;
          const date = calendarDate(year, month, day);
          const isSelected = day === selectedDay;
          const hasProjects = datesWithProjects.has(dateKey(date));
          return (
            <button
              key={index}
              type="button"
              tabIndex={isSelected ? 0 : -1}
              aria-label={`${dateFormat.format(date)}${hasProjects ? ', project starts scheduled' : ''}`}
              aria-pressed={isSelected}
              onClick={() => setSelected(date)}
              onKeyDown={moveDay}
              className="relative grid h-8 min-w-0 cursor-pointer place-items-center rounded-md font-medium tabular-nums hover:bg-surface-secondary aria-pressed:bg-accent aria-pressed:text-accent-foreground"
            >
              {day}
              {hasProjects && (
                <i aria-hidden className={`absolute bottom-0.5 size-1 rounded-full ${isSelected ? 'bg-accent-foreground' : 'bg-accent'}`} />
              )}
            </button>
          );
        })}
      </div>
      <div aria-live="polite" className="mt-3 space-y-2 border-t border-border pt-3">
        <p className="text-xs font-medium text-muted">{dateFormat.format(selected)}</p>
        {scheduled.length > 0 ? (
          <ul className="space-y-2">
            {scheduled.map(({ id, name, status }) => (
              <li key={id} className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-sm font-medium wrap-anywhere">{name}</span>
                <StatusBadge status={status} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No project starts scheduled.</p>
        )}
      </div>
    </section>
  );
}

const milestones = ['Confirm project scope', 'Assign reviewers', 'Review accessibility', 'Share launch notes'];

function MilestoneChecklist({ onToggle }: { onToggle: (title: string, checked: boolean) => void }) {
  const [completed, setCompleted] = useState(milestones.slice(0, 2));

  return (
    <section aria-labelledby="milestones-title" className={widgetCard}>
      <h3 id="milestones-title" className="flex items-center gap-2 font-semibold">
        <ListChecks aria-hidden className="size-4 text-accent" /> Launch milestones
      </h3>
      <div className="mt-4 rounded-lg border border-border bg-surface-secondary/55 p-3">
        <p role="status" className="mb-2 text-sm font-medium">
          {completed.length} of {milestones.length} complete
        </p>
        <NProgress accessibilityLabel="Milestone completion" value={completed.length} max={milestones.length} className={progressClass} />
      </div>
      <ul className="mt-3 divide-y divide-border">
        {milestones.map((task) => (
          <li key={task}>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 py-2 text-sm">
              <NCheck
                className="peer size-4 shrink-0 cursor-pointer accent-accent"
                checked={completed.includes(task)}
                onChange={(checked) => {
                  setCompleted((previous) => (checked ? [...previous, task] : previous.filter((title) => title !== task)));
                  onToggle(task, checked);
                }}
              />
              <span className="peer-checked:text-muted peer-checked:line-through">{task}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

const activityFilters = [
  { value: 'all', label: 'All activity' },
  { value: 'project', label: 'Projects' },
  { value: 'milestone', label: 'Milestones' }
];

function ActivityFeed({ activity }: { activity: DashboardActivity[] }) {
  const [filter, setFilter] = useState('all');
  const visible = activity.filter(({ kind }) => filter === 'all' || kind === filter).slice(0, 5);

  return (
    <section aria-labelledby="activity-title" className={`${widgetCard} sm:col-span-2 xl:col-span-1`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="activity-title" className="flex items-center gap-2 font-semibold">
          <Clock aria-hidden className="size-4 text-accent" /> Recent activity
        </h3>
        <NSelect
          accessibilityLabel="Filter activity"
          value={filter}
          onValueChange={setFilter}
          options={activityFilters}
          className="min-h-8 cursor-pointer rounded-md border border-border bg-field-background px-2 text-xs text-field-foreground hover:border-separator"
        />
      </div>
      {visible.length > 0 ? (
        <ol aria-live="polite" className="mt-3 divide-y divide-border">
          {visible.map(({ id, kind, title, action }) => {
            const Icon = kind === 'project' ? FolderOpen : Check;
            return (
              <li key={id} className="flex items-start gap-2.5 py-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent">
                  <Icon aria-hidden className="size-4" />
                </span>
                <div>
                  <p className="text-xs text-muted">{action}</p>
                  <p className="mt-0.5 text-sm font-medium wrap-anywhere">{title}</p>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted">
          <Inbox aria-hidden className="size-4" /> No activity to show.
        </p>
      )}
    </section>
  );
}

export function BudgetTracker({ projects }: { projects: Project[] }) {
  const [limit, setLimit] = useState(5_000_000);
  const budgets = projects
    .flatMap(({ id, name, budget }) => (budget === undefined ? [] : [{ id, name, cents: Math.round(budget * 100) }]))
    .sort((first, second) => second.cents - first.cents);
  const allocated = budgets.reduce((total, { cents }) => total + cents, 0);
  const remaining = limit - allocated;

  function updateLimit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(new FormData(event.currentTarget).get('budget-limit'));
    if (Number.isFinite(amount) && amount > 0) setLimit(Math.round(amount * 100));
  }

  return (
    <section id="budget" aria-labelledby="budget-title" className={`${widgetCard} scroll-mt-[9rem]`}>
      <h2 id="budget-title" className="text-xl font-semibold tracking-tight">
        Project budget
      </h2>
      <dl aria-live="polite" className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1 rounded-t-lg bg-surface-secondary/60 px-3 pt-3">
        <div>
          <dt className="text-xs text-muted">Allocated</dt>
          <dd className="mt-1 font-semibold tabular-nums wrap-anywhere">{formatBudget(allocated / 100)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">{remaining < 0 ? 'Over limit' : 'Remaining'}</dt>
          <dd className={`mt-1 font-semibold tabular-nums wrap-anywhere ${remaining < 0 ? 'text-warning' : ''}`}>
            {formatBudget(Math.abs(remaining) / 100)}
          </dd>
        </div>
      </dl>
      <div className="rounded-b-lg bg-surface-secondary/60 px-3 pt-3 pb-3">
        <NProgress
          accessibilityLabel="Allocated project budget"
          value={Math.min(allocated, limit)}
          max={limit}
          className={progressClass}
        />
      </div>
      {remaining < 0 && (
        <NAlert type="warning" title="Budget exceeded" message="Project allocations exceed the workspace limit." className="mt-3 border border-warning/30" />
      )}
      <form onSubmit={updateLimit} className="mt-4">
        <label htmlFor="budget-limit" className="text-xs font-medium text-muted">Workspace limit (USD)</label>
        <div className="mt-1.5 flex items-stretch gap-2">
          <NInput
            id="budget-limit"
            name="budget-limit"
            type="number"
            min={0.01}
            max={100_000_000}
            step={0.01}
            required
            defaultValue={String(limit / 100)}
            className={fieldClass}
          />
          <NButton type="submit" className={`${BUTTON_SMALL} shrink-0`}>Set limit</NButton>
        </div>
      </form>
      <h3 className="mt-5 border-t border-border pt-4 text-sm font-semibold">Allocations by project</h3>
      {budgets.length > 0 ? (
        <ul className="mt-1 max-h-48 divide-y divide-border overflow-y-auto text-sm [scrollbar-gutter:stable]">
          {budgets.map(({ id, name, cents }) => (
            <li key={id} className="flex items-baseline justify-between gap-3 py-2.5">
              <span className="min-w-0 wrap-anywhere">{name}</span>
              <span className="shrink-0 tabular-nums text-muted">{formatBudget(cents / 100)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">No project budgets have been set.</p>
      )}
    </section>
  );
}

export default function DashboardWidgets({
  projects,
  activity,
  onMilestoneToggle
}: {
  projects: Project[];
  activity: DashboardActivity[];
  onMilestoneToggle: (title: string, checked: boolean) => void;
}) {
  return (
    <section id="widgets" aria-labelledby="widgets-title" className="scroll-mt-[9rem]">
      <h2 id="widgets-title" className="mb-3 text-xl font-semibold tracking-tight">
        Workspace widgets
      </h2>
      <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <ProjectCalendar projects={projects} />
        <MilestoneChecklist onToggle={onMilestoneToggle} />
        <ActivityFeed activity={activity} />
      </div>
    </section>
  );
}
