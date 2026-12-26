import { Injectable } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma.service';
import type { FailureReason, SendMessageRequest } from '@messaging/shared';
import type { Message } from '@messaging/database';

@Injectable()
export class MessagesRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(input: SendMessageRequest): Promise<Message> {
    return this.prisma.message.create({
      data: {
        ...input,
        status: 'queued',
      },
    });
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
