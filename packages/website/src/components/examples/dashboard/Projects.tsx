import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { NBadge, NButton, NEmptyState, NInput, NSelect, NSlider, NTextarea } from 'nayan-ui/components';
import { ArrowUpRight, FolderOpen, Plus, Search, X } from '@/design/Icons';
import { BUTTON_PRIMARY, BUTTON_SMALL, CARD } from '@/design/system';

export const projectStatuses = ['In progress', 'In review', 'Complete'] as const;
export type ProjectStatus = (typeof projectStatuses)[number];
export type Project = {
  id: number;
  name: string;
  owner: string;
  type: string;
  status: ProjectStatus;
  date: string;
  priority?: string;
  budget?: number;
  progress?: number;
  notes?: string;
  updates?: boolean;
  pinned?: boolean;
};

export const sampleProjects: Project[] = [
  { id: 1, name: 'Website refresh', owner: 'Avery Brooks', type: 'Design', status: 'In progress', date: '2026-12-02', budget: 8000 },
  { id: 2, name: 'Onboarding flow', owner: 'Jordan Lee', type: 'Development', status: 'In review', date: '2026-12-04', budget: 12500 },
  { id: 3, name: 'Component audit', owner: 'Sam Rivera', type: 'Research', status: 'Complete', date: '2026-12-08', budget: 4500 },
  { id: 4, name: 'Launch checklist', owner: 'Riley Chen', type: 'Operations', status: 'In progress', date: '2026-12-12', budget: 7500 }
];

export const projectStatusColors = { 'In progress': 'accent', 'In review': 'warning', Complete: 'success' } as const;

const badgeStyles = {
  'In progress': 'bg-accent/12 text-accent',
  'In review': 'bg-warning/15 text-foreground',
  Complete: 'bg-success/15 text-foreground'
};

export const fieldClass =
  'min-h-10 w-full min-w-0 rounded-lg border border-border bg-field-background px-3 py-2 text-sm text-field-foreground placeholder:text-field-placeholder hover:border-separator';
const actionClass = `${BUTTON_PRIMARY} min-h-10 px-4 py-2`;
const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });
const budgetFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const formatBudget = (budget: number) => budgetFormat.format(budget);
const formatDate = (date: string) => (date ? dateFormat.format(new Date(date)) : 'Unscheduled');

export function StatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <NBadge className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${badgeStyles[status]}`}>
      <i aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: `var(--${projectStatusColors[status]})` }} />
      {status}
    </NBadge>
  );
}

export function DashboardDialog({
  dialogRef,
  id,
  title,
  children
}: {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={id}
      className="m-auto max-h-[85dvh] w-[min(30rem,calc(100%-2rem))] overflow-auto rounded-2xl border border-border bg-overlay p-5 text-overlay-foreground shadow-2xl backdrop:bg-foreground/30"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <h3 id={id} className="text-lg font-semibold tracking-tight">
          {title}
        </h3>
        <button
          type="button"
          aria-label="Close dialog"
          onClick={() => dialogRef.current?.close()}
          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg border border-border hover:bg-surface-secondary"
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function ProjectsTable({
  projects,
  onStatusChange
}: {
  projects: Project[];
  onStatusChange: (project: Project, status: ProjectStatus) => void;
}) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [view, setView] = useState<'table' | 'board'>('table');
  const [sort, setSort] = useState('default');
  const [selectedId, setSelectedId] = useState<number>();
  const dialog = useRef<HTMLDialogElement>(null);
  const selected = projects.find(({ id }) => id === selectedId);
  const term = query.trim().toLocaleLowerCase();
  const visible = projects.filter(
    (project) =>
      (status === 'all' || project.status === status) &&
      [project.name, project.owner, project.type].some((value) => value.toLocaleLowerCase().includes(term))
  );
  if (sort === 'name') visible.sort((first, second) => first.name.localeCompare(second.name));
  if (sort === 'date') visible.sort((first, second) => (first.date || '9999').localeCompare(second.date || '9999'));

  function projectLink(project: Project) {
    return (
      <button
        type="button"
        onClick={() => {
          setSelectedId(project.id);
          dialog.current?.showModal();
        }}
        className="group inline-flex max-w-full cursor-pointer items-center gap-1 text-left text-sm font-semibold wrap-anywhere hover:text-accent"
      >
        {project.name} <ArrowUpRight aria-hidden className="size-3 shrink-0 text-muted group-hover:text-accent" />
      </button>
    );
  }

  return (
    <section id="projects" aria-labelledby="projects-title" className={`${CARD} scroll-mt-[9rem] min-w-0 overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div>
          <h2 id="projects-title" className="text-xl font-semibold tracking-tight">
            Projects
          </h2>
          <p role="status" className="mt-1 text-xs text-muted">
            {visible.length} of {projects.length} projects
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <fieldset className="flex gap-1 rounded-lg border border-border bg-background p-1 text-xs font-medium">
            <legend className="sr-only">Project layout</legend>
            {(['table', 'board'] as const).map((layout) => (
              <label key={layout} className="cursor-pointer">
                <input
                  type="radio"
                  name="project-layout"
                  value={layout}
                  checked={view === layout}
                  onChange={() => setView(layout)}
                  className="peer sr-only"
                />
                <span className="block rounded-md px-2.5 py-1.5 text-muted capitalize peer-checked:bg-surface-tertiary peer-checked:text-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-focus">
                  {layout}
                </span>
              </label>
            ))}
          </fieldset>
          <a href="#project-form" className={actionClass}>
            <Plus aria-hidden className="size-4" /> New project
          </a>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 border-y border-border bg-surface-secondary/60 px-4 py-3 sm:px-5">
        <label className="relative min-w-36 flex-1 sm:flex-none">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <NInput
            type="search"
            className={`${fieldClass} pl-9`}
            placeholder="Search projects…"
            accessibilityLabel="Search projects"
            value={query}
            onChangeText={setQuery}
          />
        </label>
        <NSelect
          className={fieldClass.replace('w-full', 'w-auto')}
          accessibilityLabel="Filter project status"
          value={status}
          onValueChange={setStatus}
          options={[{ value: 'all', label: 'All statuses' }, ...projectStatuses.map((label) => ({ label, value: label }))]}
        />
        <NSelect
          className={fieldClass.replace('w-full', 'w-auto')}
          accessibilityLabel="Sort projects"
          value={sort}
          onValueChange={setSort}
          options={[
            { value: 'default', label: 'Default order' },
            { value: 'name', label: 'Name A–Z' },
            { value: 'date', label: 'Start date' }
          ]}
        />
      </div>
      {visible.length > 0 && view === 'board' && (
        <div className="grid gap-3 p-4 lg:grid-cols-3 sm:p-5" aria-label="Project board">
          {projectStatuses
            .filter((label) => status === 'all' || status === label)
            .map((label) => {
              const cards = visible.filter((project) => project.status === label);
              return (
                <section key={label} aria-label={label} className="min-w-0 rounded-xl border border-border bg-surface-secondary/55 p-3">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3>
                      <StatusBadge status={label} />
                    </h3>
                    <span className="text-xs font-medium tabular-nums text-muted">{cards.length}</span>
                  </div>
                  {cards.length ? (
                    <ul className="space-y-2">
                      {cards.map((project) => (
                        <li key={project.id} className="rounded-lg border border-border bg-surface p-3">
                          {projectLink(project)}
                          <p className="mt-1 text-xs wrap-anywhere text-muted">{project.owner}</p>
                          <p className="mt-2 text-xs text-muted">{formatDate(project.date)}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted">
                      No projects in this status.
                    </p>
                  )}
                </section>
              );
            })}
        </div>
      )}
      {visible.length > 0 && view === 'table' && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs text-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium sm:px-5">
                  Project
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="hidden px-3 py-3 font-medium sm:table-cell">
                  Start date
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.map((project) => (
                <tr key={project.id} className="hover:bg-surface-secondary/60">
                  <td className="px-4 py-2.5 sm:px-5">
                    {projectLink(project)}
                    <p className="mt-0.5 text-xs break-all text-muted">{project.owner}</p>
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusBadge status={project.status} />
                  </td>
                  <td className="hidden px-3 py-2.5 text-xs whitespace-nowrap text-muted sm:table-cell">{formatDate(project.date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {visible.length === 0 && (
        <div className="p-4 sm:p-5">
          <NEmptyState
            title="No projects match these filters"
            icon={<FolderOpen aria-hidden className="size-6 text-accent" />}
            actions={
              <NButton
                type="button"
                className={BUTTON_SMALL}
                onPress={() => {
                  setQuery('');
                  setStatus('all');
                }}
              >
                Clear filters
              </NButton>
            }
          />
        </div>
      )}
      <DashboardDialog dialogRef={dialog} id="project-detail-title" title={selected?.name ?? 'Project details'}>
        {selected && (
          <>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm wrap-anywhere [&_dt]:mb-1 [&_dt]:text-xs [&_dt]:text-muted">
              <div>
                <dt>Owner</dt>
                <dd>{selected.owner}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>
                  <StatusBadge status={selected.status} />
                </dd>
              </div>
              <div>
                <dt>Type</dt>
                <dd>{selected.type}</dd>
              </div>
              <div>
                <dt>Start date</dt>
                <dd>{formatDate(selected.date)}</dd>
              </div>
              {selected.priority && (
                <div>
                  <dt>Priority</dt>
                  <dd>{selected.priority}</dd>
                </div>
              )}
              {selected.budget !== undefined && (
                <div>
                  <dt>Budget</dt>
                  <dd>{formatBudget(selected.budget)}</dd>
                </div>
              )}
              {selected.progress !== undefined && (
                <div>
                  <dt>Progress</dt>
                  <dd>{selected.progress}%</dd>
                </div>
              )}
              {selected.updates !== undefined && (
                <div>
                  <dt>Updates</dt>
                  <dd>{selected.updates ? 'Enabled' : 'Off'}</dd>
                </div>
              )}
              {selected.pinned && (
                <div>
                  <dt>Pinned</dt>
                  <dd>Yes</dd>
                </div>
              )}
            </dl>
            {selected.notes && (
              <p className="mt-4 border-t border-border pt-4 text-sm wrap-anywhere whitespace-pre-wrap text-muted">{selected.notes}</p>
            )}
            <div className="mt-4 border-t border-border pt-4">
              <label className="grid gap-1.5 text-sm font-medium">
                Change project status
                <NSelect
                  className={fieldClass}
                  accessibilityLabel="Change project status"
                  value={selected.status}
                  onValueChange={(value) => {
                    const next = projectStatuses.find((label) => label === value);
                    if (next && next !== selected.status) onStatusChange(selected, next);
                  }}
                  options={projectStatuses.map((label) => ({ label, value: label }))}
                />
              </label>
            </div>
          </>
        )}
      </DashboardDialog>
    </section>
  );
}

export function ProjectForm({ onCreate }: { onCreate: (project: Omit<Project, 'id'>) => void }) {
  const [progress, setProgress] = useState(25);
  const [type, setType] = useState('');

  function reset() {
    setProgress(25);
    setType('');
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const get = (name: string) => String(values.get(name) ?? '').trim();
    onCreate({
      name: get('project-name'),
      owner: get('owner'),
      type,
      status: progress === 100 ? 'Complete' : 'In progress',
      date: get('date'),
      budget: get('budget') ? Number(get('budget')) : undefined,
      priority: get('priority'),
      progress,
      notes: get('notes'),
      updates: values.has('updates'),
      pinned: values.has('pinned')
    });
    form.reset();
  }

  return (
    <section id="project-form" aria-labelledby="form-title" className={`${CARD} scroll-mt-[9rem] p-4 sm:p-5`}>
      <h2 id="form-title" className="text-xl font-semibold tracking-tight">
        Create a project
      </h2>
      <p className="mt-1 text-sm text-muted">Add a project to the dashboard’s sample data.</p>
      <form onSubmit={submit} onReset={reset} className="mt-4 grid gap-4 text-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1.5 font-medium">
            Project name{' '}
            <NInput name="project-name" required pattern=".*\S.*" maxLength={72} placeholder="e.g. Brand refresh" className={fieldClass} />
          </label>
          <label className="grid gap-1.5 font-medium">
            Owner email <NInput name="owner" type="email" required maxLength={120} placeholder="name@example.com" className={fieldClass} />
          </label>
          <label className="grid gap-1.5 font-medium">
            Project type
            <NSelect
              name="project-type"
              required
              className={fieldClass}
              placeholder="Select a type"
              accessibilityLabel="Project type"
              value={type}
              onValueChange={setType}
              options={['Design', 'Development', 'Research', 'Operations'].map((label) => ({ label, value: label }))}
            />
          </label>
          <label className="grid gap-1.5 font-medium">
            Start date <input name="date" type="date" className={fieldClass} />
          </label>
          <label className="grid gap-1.5 font-medium">
            Budget (USD) <input name="budget" type="number" min="0" max="100000000" step="0.01" placeholder="0.00" className={fieldClass} />
          </label>
          <label className="grid gap-1.5 font-medium">
            <span className="flex justify-between">
              Progress <output className="text-muted">{progress}%</output>
            </span>
            <NSlider
              accessibilityLabel="Progress"
              value={progress}
              onValueChange={setProgress}
              min={0}
              max={100}
              step={5}
              className="h-10 w-full cursor-pointer accent-accent"
            />
          </label>
        </div>
        <fieldset className="rounded-lg border border-border px-3 py-2.5">
          <legend className="px-1 font-medium">Priority</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {['Low', 'Normal', 'High'].map((priority) => (
              <label key={priority} className="flex cursor-pointer items-center gap-1.5">
                <input type="radio" name="priority" value={priority} defaultChecked={priority === 'Normal'} className="size-4 accent-accent" />
                {priority}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="grid gap-1.5 font-medium">
          Notes <NTextarea name="notes" rows={3} maxLength={500} placeholder="Add context for your team" className={`${fieldClass} resize-y`} />
        </label>
        <div className="flex flex-wrap gap-x-4 gap-y-3">
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" name="updates" className="size-4 accent-accent" /> Email updates
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" role="switch" name="pinned" className="peer sr-only" />
            <span
              aria-hidden
              className="relative h-5 w-9 rounded-full bg-separator before:absolute before:start-0.5 before:top-0.5 before:size-4 before:rounded-full before:bg-surface peer-checked:bg-accent peer-checked:before:translate-x-4 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus"
            />
            Pin project
          </label>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          <NButton type="submit" className={actionClass}>
            Create project
          </NButton>
          <button type="reset" className={BUTTON_SMALL}>
            Reset
          </button>
        </div>
      </form>
    </section>
  );
}
