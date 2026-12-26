export const MESSAGE_STATUSES = ['queued', 'processing', 'sent', 'failed'] as const;

export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

export function statusRank(status: MessageStatus): number {
  switch (status) {
    case 'queued':
      return 0;
    case 'processing':
      return 1;
    case 'sent':
      return 2;
    case 'failed':
      return 2;
  }
}
