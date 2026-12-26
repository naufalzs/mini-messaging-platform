import { statusRank, type MessageDto, type MessageStatusEvent } from '@messaging/shared';

export interface MessagesState {
  messages: MessageDto[];
}

export type MessagesAction =
  | { type: 'reset' }
  | { type: 'loaded'; messages: MessageDto[] }
  | { type: 'upserted'; message: MessageDto }
  | { type: 'statusChanged'; event: MessageStatusEvent };

export const initialMessagesState: MessagesState = { messages: [] };

type StatusSnapshot = Pick<MessageDto, 'status' | 'updatedAt'>;

export function isNewerStatus(current: StatusSnapshot, incoming: StatusSnapshot): boolean {
  const rankDelta = statusRank(incoming.status) - statusRank(current.status);
  if (rankDelta !== 0) return rankDelta > 0;
  return Date.parse(incoming.updatedAt) > Date.parse(current.updatedAt);
}

function merge(existing: MessageDto[], incoming: MessageDto[]): MessageDto[] {
  const byId = new Map(existing.map((m) => [m.id, m]));
  incoming.forEach((n) => {
    const current = byId.get(n.id);
    if (!current || isNewerStatus(current, n)) {
      byId.set(n.id, n);
    }
  });
  return [...byId.values()].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function messagesReducer(state: MessagesState, action: MessagesAction): MessagesState {
  switch (action.type) {
    case 'reset':
      return initialMessagesState;
    case 'loaded':
      return { messages: merge(state.messages, action.messages) };
    case 'upserted':
      return { messages: merge(state.messages, [action.message]) };
    case 'statusChanged': {
      const current = state.messages.find((m) => m.id === action.event.messageId);
      if (!current || !isNewerStatus(current, action.event)) return state;
      const updated = {
        ...current,
        status: action.event.status,
        failureReason: action.event.failureReason,
        updatedAt: action.event.updatedAt,
      };
      return { messages: state.messages.map((m) => (m.id === updated.id ? updated : m)) };
    }
  }
}
