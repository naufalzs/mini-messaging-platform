import { Injectable } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma.service';
import type { FailureReason, SendMessageRequest } from '@messaging/shared';
import type { Message } from '@messaging/database';

export interface IdempotencyRecord {
  key: string;
  requestHash: string;
}

@Injectable()
export class MessagesRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(input: SendMessageRequest, idempotency: IdempotencyRecord | null): Promise<Message> {
    return this.prisma.message.create({
      data: {
        ...input,
        status: 'queued',
        ...(idempotency ? { idempotency: { create: idempotency } } : {}),
      },
    });
  }

  findByIdempotencyKey(key: string) {
    return this.prisma.idempotencyKey.findUnique({ where: { key }, include: { message: true } });
  }

  async deleteIdempotencyKeysOlderThan(cutoff: Date): Promise<number> {
    const { count } = await this.prisma.idempotencyKey.deleteMany({
      where: { createdAt: { lt: cutoff } },
    });
    return count;
  }

  markFailed(id: string, failureReason: FailureReason): Promise<Message> {
    return this.prisma.message.update({
      where: { id },
      data: {
        status: 'failed',
        failureReason,
      },
    });
  }

  findByReceiver(receiver: string, limit: number): Promise<Message[]> {
    return this.prisma.message.findMany({
      where: { receiver },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
