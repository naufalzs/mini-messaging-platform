import type { FailureReason, MessageStatus } from '@messaging/shared';
import { Badge } from '@/components/ui/badge';
import { failureReasonLabel } from '@/lib/failure-reason';
import { cn } from '@/lib/utils';

const STYLES: Record<MessageStatus, { label: string; badge: string; dot: string }> = {
  queued: {
    label: 'Queued',
    badge: 'bg-status-queued-bg text-status-queued-fg ring-status-queued-ring',
    dot: 'bg-status-queued-dot',
  },
  processing: {
    label: 'Processing',
    badge: 'bg-status-processing-bg text-status-processing-fg ring-status-processing-ring',
    dot: 'bg-status-processing-dot',
  },
  sent: {
    label: 'Sent',
    badge: 'bg-status-sent-bg text-status-sent-fg ring-status-sent-ring',
    dot: 'bg-status-sent-dot',
  },
  failed: {
    label: 'Failed',
    badge: 'bg-status-failed-bg text-status-failed-fg ring-status-failed-ring',
    dot: 'bg-status-failed-dot',
  },
};

interface StatusBadgeProps {
  status: MessageStatus;
  failureReason?: FailureReason | null;
}

export function StatusBadge({ status, failureReason }: StatusBadgeProps) {
  const style = STYLES[status];
  return (
    <div className="flex flex-col items-start gap-1">
      <Badge
        className={cn(
          'gap-1.5 px-2.5 ring-1 ring-inset transition-colors duration-300 motion-reduce:transition-none',
          style.badge,
        )}
      >
        <span aria-hidden className={cn('size-1.5 rounded-full', style.dot)} />
        {style.label}
      </Badge>
      {failureReason ? (
        <span
          className={cn(
            'text-xs font-medium',
            status === 'processing' ? 'text-status-processing-fg' : 'text-status-failed-note',
          )}
        >
          {status === 'processing'
            ? `Retrying after ${failureReasonLabel(failureReason).toLowerCase()}`
            : failureReasonLabel(failureReason)}
        </span>
      ) : null}
    </div>
  );
}
