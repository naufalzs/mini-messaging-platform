import type { MessageDto, MessageStatusEvent } from '@messaging/shared';
import type { Message } from '@prisma/client';

export { Prisma, PrismaClient } from '@prisma/client';
export type { Message } from '@prisma/client';

export function toMessageDto(row: Message): MessageDto {
  return {
    id: row.id,
    sender: row.sender,
    receiver: row.receiver,
    message: row.message,
    status: row.status,
    failureReason: row.failureReason,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toStatusEvent(row: Message): MessageStatusEvent {
  return {
    messageId: row.id,
    receiver: row.receiver,
    status: row.status,
    failureReason: row.failureReason,
    updatedAt: row.updatedAt.toISOString(),
  };
}
