import { useRef, useState } from 'react';
import { NBadge, NButton, NLoading, NProgress } from 'nayan-ui/components';
import { ChevronDown, Heart, Inbox, Info, X } from '@/design/Icons';
import { BUTTON_PRIMARY, BUTTON_SMALL, CARD, KBD } from '@/design/system';
import { DashboardDialog, StatusBadge } from './Projects';

const ratings = [1, 2, 3, 4, 5];
const feedbackViews = ['status', 'loading', 'empty'] as const;

function FeedbackControls() {
  const [rating, setRating] = useState(0);
  const [favorite, setFavorite] = useState(false);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-secondary/45 p-3">
      <fieldset>
        <legend className="text-xs font-semibold">Rate this dashboard</legend>
        <div className="mt-1 flex items-center gap-0.5">
          {ratings.map((value) => (
            <label key={value} className="cursor-pointer">
              <input
                type="radio"
                name="dashboard-rating"
                aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`}
                checked={value === rating}
                onChange={() => setRating(value)}
                className="peer sr-only"
              />
              <span
                aria-hidden
                className={`grid size-7 place-items-center rounded-md text-lg hover:bg-surface-tertiary peer-focus-visible:outline-2 peer-focus-visible:outline-focus ${value <= rating ? 'text-accent' : 'text-muted'}`}
              >
                {value <= rating ? '★' : '☆'}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <button
        type="button"
        aria-pressed={favorite}
        onClick={() => setFavorite((pressed) => !pressed)}
        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium hover:bg-surface-secondary aria-pressed:border-accent/35 aria-pressed:bg-accent/10 aria-pressed:text-accent aria-pressed:[&_svg]:fill-current"
      >
        <Heart aria-hidden className="size-3.5" /> Favorite
      </button>
    </div>
  );
}

export default function ComponentGallery({ themeLabel, notify }: { themeLabel: string; notify: (message: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState<(typeof feedbackViews)[number]>('status');
  const [showAlert, setShowAlert] = useState(true);

  return (
    <section id="components" aria-labelledby="gallery-title" className={`${CARD} scroll-mt-[9rem] p-4 sm:p-5`}>
      <h2 id="gallery-title" className="text-xl font-semibold tracking-tight">
        UI elements
      </h2>
      <div className="mt-4 grid gap-4">
        <div>
          <h3 className="mb-2 text-sm font-semibold">Actions</h3>
          <div className="flex flex-wrap gap-2">
            <NButton type="button" onPress={() => dialog.current?.showModal()} className={`${BUTTON_PRIMARY} min-h-10 px-3 py-2`}>
              Open dialog
            </NButton>
            <NButton type="button" onPress={() => notify('This is a themed notification.')} className={BUTTON_SMALL}>
              Show toast
            </NButton>
            <NButton type="button" disabled className={BUTTON_SMALL}>
              Disabled
            </NButton>
          </div>
        </div>
        <div className="border-t border-border pt-4">
          <fieldset className="mb-3 flex w-fit gap-1 rounded-lg border border-border bg-background p-1 text-xs font-medium">
            <legend className="sr-only">Feedback preview</legend>
            {feedbackViews.map((option) => (
              <label key={option} className="cursor-pointer">
                <input type="radio" name="feedback" className="peer sr-only" checked={view === option} onChange={() => setView(option)} />
                <span className="block rounded-md px-3 py-1.5 text-muted capitalize peer-checked:bg-surface-tertiary peer-checked:text-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-focus">
                  {option}
                </span>
              </label>
            ))}
          </fieldset>
          {view === 'status' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <StatusBadge status="In progress" />
                <StatusBadge status="In review" />
                <StatusBadge status="Complete" />
              </div>
              <div>
                <div className="mb-1.5 flex justify-between text-xs font-medium">
                  <span>Storage used</span>
                  <span className="text-muted">68%</span>
                </div>
                <NProgress
                  accessibilityLabel="Storage used"
                  value={68}
                  max={100}
                  className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-surface-tertiary [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-surface-tertiary [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-accent"
                />
              </div>
            </div>
          ) : view === 'loading' ? (
            <div className="flex items-center gap-4 rounded-lg bg-surface-secondary p-3">
              <NLoading size="small" fill={false} accessibilityLabel="Loading preview" />
              <div aria-hidden className="flex-1 space-y-2 motion-safe:animate-pulse">
                <div className="h-2 w-1/2 rounded-full bg-surface-tertiary" />
                <div className="h-2 w-4/5 rounded-full bg-surface-tertiary" />
              </div>
            </div>
          ) : (
            <div className="grid justify-items-center gap-1.5 rounded-lg border border-dashed border-border bg-surface-secondary/45 p-4 text-center">
              <Inbox aria-hidden className="size-5 text-muted" />
              <p className="text-sm font-semibold">No messages yet</p>
              <p className="text-xs text-muted">New messages will appear here.</p>
            </div>
          )}
        </div>
        <FeedbackControls />
        <div className="min-h-12">
          {showAlert ? (
            <div className="flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/12 px-3 py-2 text-xs">
              <Info aria-hidden className="size-4 shrink-0" />
              <p className="flex-1">
                <strong>Storage reminder.</strong> Review your limits before inviting more members.
              </p>
              <button
                type="button"
                aria-label="Dismiss storage reminder"
                onClick={() => setShowAlert(false)}
                className="grid size-7 cursor-pointer place-items-center rounded-md hover:bg-warning/20"
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>
          ) : (
            <button type="button" className={BUTTON_SMALL} onClick={() => setShowAlert(true)}>
              Restore reminder
            </button>
          )}
        </div>
        <details className="group rounded-lg border border-border">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-surface-secondary [&::-webkit-details-marker]:hidden">
            Keyboard shortcuts <ChevronDown aria-hidden className="size-4 text-muted group-open:rotate-180" />
          </summary>
          <p className="border-t border-border px-3 py-2 text-xs leading-7 text-muted">
            Use <kbd className={KBD}>Tab</kbd> to move between controls and <kbd className={KBD}>Esc</kbd> to close a dialog.
          </p>
        </details>
      </div>
      <DashboardDialog dialogRef={dialog} id="theme-dialog-title" title="Theme preview">
        <p className="text-sm text-muted">The dashboard is using the {themeLabel} theme.</p>
        <div className="mt-4 flex items-center gap-2">
          <NBadge className="rounded-full bg-accent/12 px-3 py-1 text-xs font-semibold text-accent">{themeLabel}</NBadge>
          <button type="button" className={BUTTON_SMALL} onClick={() => dialog.current?.close()}>
            Done
          </button>
        </div>
      </DashboardDialog>
    </section>
  );
}
