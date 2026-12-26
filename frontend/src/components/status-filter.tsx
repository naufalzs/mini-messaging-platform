'use client';

import { MESSAGE_STATUSES, type MessageStatus } from '@messaging/shared';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';

export type StatusFilterValue = 'all' | MessageStatus;

const LABELS: Record<StatusFilterValue, string> = {
  all: 'All',
  queued: 'Queued',
  processing: 'Processing',
  sent: 'Sent',
  failed: 'Failed',
};

interface StatusFilterProps {
  value: StatusFilterValue;
  counts: Record<StatusFilterValue, number>;
  onChange: (value: StatusFilterValue) => void;
}

export function StatusFilter({ value, counts, onChange }: StatusFilterProps) {
  const options: StatusFilterValue[] = ['all', ...MESSAGE_STATUSES];
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(next) => next && onChange(next as StatusFilterValue)}
      aria-label="Filter by status"
      className="flex flex-wrap gap-2"
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option}
          value={option}
          className={cn(
            'h-8 rounded-full! border-0 bg-card px-3 text-sm text-foreground ring-1 ring-inset ring-input hover:bg-muted hover:text-foreground',
            'data-[state=on]:bg-foreground data-[state=on]:text-card data-[state=on]:ring-foreground',
          )}
        >
          {LABELS[option]}
          <span
            className={cn(
              'ml-1 rounded-full px-1.5 text-xs tabular',
              option === 'failed' && counts.failed > 0
                ? 'bg-status-failed-bg text-status-failed-fg'
                : 'bg-muted text-muted-foreground',
            )}
          >
            {counts[option]}
          </span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
