import { Injectable } from '@nestjs/common';
import type { Message } from '@messaging/database';
import type { FailureReason } from '@messaging/shared';
import { PrismaService } from '../infrastructure/prisma.service';
import type { DeliveryFailure, DeliveryOutcome } from './delivery-simulator';

@Injectable()
export class MessageRepository {
  constructor(private readonly prisma: PrismaService) {}

  async claim(id: string): Promise<Message | null> {
    const [claimed] = await this.prisma.message.updateManyAndReturn({
      where: { id, status: { in: ['queued', 'processing'] } },
      data: { status: 'processing' },
    });

    return claimed ?? null;
  }

  async complete(id: string, outcome: DeliveryOutcome): Promise<Message | null> {
    const [completed] = await this.prisma.message.updateManyAndReturn({
      where: { id, status: 'processing' },
      data: {
        status: outcome.status,
        failureReason: outcome.status === 'failed' ? outcome.reason : null,
      },
    });

    return completed ?? null;
  }

  async recordRetry(id: string, reason: DeliveryFailure): Promise<Message | null> {
    const [pending] = await this.prisma.message.updateManyAndReturn({
      where: { id, status: 'processing' },
      data: { failureReason: reason },
    });

    return pending ?? null;
  }

  async markFailed(id: string, reason: FailureReason): Promise<Message | null> {
    const [failed] = await this.prisma.message.updateManyAndReturn({
      where: { id, status: { in: ['queued', 'processing'] } },
      data: { status: 'failed', failureReason: reason },
    });

    return failed ?? null;
  }
}
