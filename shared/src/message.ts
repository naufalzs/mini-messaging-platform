import type { FailureReason } from './failure';
import type { MessageStatus } from './status';

export const PHONE_PATTERN = /^0\d{7,14}$/;
export const PHONE_HINT = 'digits only, starting with 0, 8–15 characters (e.g. 081234567890)';
export const SAME_NUMBER_HINT = 'receiver must be different from sender';
export const MESSAGE_MAX_LENGTH = 4096;

export const IDEMPOTENCY_KEY_HEADER = 'idempotency-key';
export const IDEMPOTENT_REPLAY_HEADER = 'idempotent-replayed';
export const IDEMPOTENCY_KEY_PATTERN = /^[\x21-\x7e]{1,255}$/;

export function isValidPhone(value: unknown): value is string {
  return typeof value === 'string' && PHONE_PATTERN.test(value);
}

export interface SendMessageRequest {
  sender: string;
  receiver: string;
  message: string;
}

export interface MessageDto {
  id: string;
  sender: string;
  receiver: string;
  message: string;
  status: MessageStatus;
  failureReason: FailureReason | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
  details?: unknown;
  path: string;
  timestamp: string;
}
