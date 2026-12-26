'use client';

import { useConnection, type ConnectionState } from '@/hooks/use-connection';
import { formatTime } from '@/lib/format';
import { cn } from '@/lib/utils';

const STYLES: Record<ConnectionState, { label: string; pill: string; dot: string }> = {
  live: {
    label: 'Live',
    pill: 'bg-status-sent-bg text-status-sent-fg ring-status-sent-ring',
    dot: 'bg-status-sent-dot',
  },
  reconnecting: {
    label: 'Reconnecting',
    pill: 'bg-status-processing-bg text-status-processing-fg ring-status-processing-ring',
    dot: 'bg-status-processing-dot motion-safe:animate-pulse',
  },
  offline: {
    label: 'Offline',
    pill: 'bg-status-failed-bg text-status-failed-fg ring-status-failed-ring',
    dot: 'bg-status-failed-dot',
  },
};

export function ConnectionIndicator({ lastUpdatedAt }: { lastUpdatedAt: number | null }) {
  const state = useConnection();
  const style = STYLES[state];
  return (
    <div className="flex items-center gap-3">
      {lastUpdatedAt ? (
        <span className="text-xs text-muted-foreground tabular">
          Updated {formatTime(lastUpdatedAt)}
        </span>
      ) : null}
      <span
        role="status"
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
          style.pill,
        )}
      >
        <span aria-hidden className={cn('size-1.5 rounded-full', style.dot)} />
        {style.label}
      </span>
    </div>
  );
}
