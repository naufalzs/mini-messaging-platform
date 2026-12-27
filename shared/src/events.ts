import { z } from 'zod';
import { FAILURE_REASONS } from './failure';
import { MESSAGE_STATUSES } from './status';

// RABBIT MQ Topology
export const TOPOLOGY = {
  sendQueue: {
    name: 'messages.send',
    options: {
      durable: true,
    },
  },
  retryQueue: {
    name: 'messages.send.retry',
    options: {
      durable: true,
      deadLetterExchange: '',
      deadLetterRoutingKey: 'messages.send',
    },
  },
  deadLetterQueue: {
    name: 'messages.send.dead',
    options: {
      durable: true,
    },
  },
  statusExchange: {
    name: 'message.status',
    type: 'fanout',
    options: {
      durable: true,
    },
  },
} as const;

export const ATTEMPT_HEADER = 'x-attempt';
export const DEAD_LETTER_REASON_HEADER = 'x-dead-letter-reason';

// RABBIT MQ Message Schemas
export const SendMessageJobSchema = z.object({
  messageId: z.uuid(),
});
export type SendMessageJob = z.infer<typeof SendMessageJobSchema>;

// RABBIT MQ Event Schemas
export const MessageStatusEventSchema = z.object({
  messageId: z.uuid(),
  receiver: z.string(),
  status: z.enum(MESSAGE_STATUSES),
  failureReason: z.enum(FAILURE_REASONS).nullable(),
  updatedAt: z.iso.datetime(),
});
export type MessageStatusEvent = z.infer<typeof MessageStatusEventSchema>;

export function parseJson<T>(schema: z.ZodType<T>, raw: string): T | null {
  try {
    const result = schema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

//  WEBSOCKETS
export const WS_EVENTS = {
  subscribe: 'subscribe',
  unsubscribe: 'unsubscribe',
  status: 'message.status',
} as const;

export interface SubscribePayload {
  receiver: string;
}

export interface SubscribeAck {
  ok: boolean;
  error?: string;
}

export function receiverRoom(receiver: string): string {
  return `receiver:${receiver}`;
}
