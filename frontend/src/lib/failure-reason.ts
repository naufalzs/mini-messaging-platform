import type { FailureReason } from '@messaging/shared';

const LABELS: Record<FailureReason, string> = {
  carrier_timeout: 'Carrier timeout',
  recipient_unreachable: 'Recipient unreachable',
  invalid_number: 'Invalid number',
  queue_unavailable: 'Could not be queued',
  processing_error: 'Could not be processed',
};

export function failureReasonLabel(reason: FailureReason): string {
  return LABELS[reason];
}
