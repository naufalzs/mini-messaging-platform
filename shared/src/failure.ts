export const FAILURE_REASONS = [
  'carrier_timeout',
  'recipient_unreachable',
  'invalid_number',
  'queue_unavailable',
  'processing_error',
] as const;

export type FailureReason = (typeof FAILURE_REASONS)[number];
