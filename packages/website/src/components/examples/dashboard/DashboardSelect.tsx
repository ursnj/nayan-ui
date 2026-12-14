import type { ReactNode } from 'react';
import { NSelect, type NSelectProps } from 'nayan-ui/components';
import { ChevronDown } from '@/design/Icons';

type DashboardSelectProps = Omit<NSelectProps, 'className'> & {
  compact?: boolean;
  leading?: ReactNode;
};

export default function DashboardSelect({ compact, leading, ...props }: DashboardSelectProps) {
  return (
    <span className="relative inline-block max-w-full min-w-0">
      {leading && (
        <span aria-hidden className="pointer-events-none absolute start-2 top-1/2 flex -translate-y-1/2 items-center">
          {leading}
        </span>
      )}
      <NSelect
        {...props}
        className={`block w-full min-w-0 cursor-pointer appearance-none truncate border border-border bg-field-background text-field-foreground hover:border-separator forced-colors:appearance-auto ${compact ? 'min-h-8 rounded-md pe-8 text-xs' : 'min-h-10 rounded-lg pe-9 text-sm'} ${leading ? 'ps-6' : compact ? 'ps-2' : 'ps-3'}`}
      />
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute end-2.5 top-1/2 size-4 -translate-y-1/2 text-muted forced-colors:hidden"
      />
    </span>
  );
}
