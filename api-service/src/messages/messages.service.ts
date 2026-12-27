import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma, toMessageDto } from '@messaging/database';
import type { MessageDto, SendMessageRequest } from '@messaging/shared';
import { createHash } from 'node:crypto';
import { API_CONFIG, type ApiConfig } from '../config/api-config';
import { MessageJobPublisher } from './message-job.publisher';
import { MessagesRepository, type IdempotencyRecord } from './messages.repository';

export interface SendResult {
  message: MessageDto;
  replayed: boolean;
}

type StoredKey = NonNullable<Awaited<ReturnType<MessagesRepository['findByIdempotencyKey']>>>;

const HOUR_MS = 60 * 60 * 1000;

@Injectable()
export class MessagesService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(MessagesService.name);
  private janitor: NodeJS.Timeout | undefined;

  constructor(
    private readonly repository: MessagesRepository,
    private readonly publisher: MessageJobPublisher,
    @Inject(API_CONFIG) private readonly config: ApiConfig,
  ) {}

  onApplicationBootstrap(): void {
    this.janitor = setInterval(() => void this.expireIdempotencyKeys(), HOUR_MS);
    this.janitor.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.janitor);
  }

  async send(request: SendMessageRequest, idempotencyKey: string | null): Promise<SendResult> {
    if (!idempotencyKey) {
      return { message: await this.create(request, null), replayed: false };
    }

    const idempotency: IdempotencyRecord = {
      key: idempotencyKey,
      requestHash: createHash('sha256')
        .update(JSON.stringify([request.sender, request.receiver, request.message]))
        .digest('hex'),
    };

    const existing = await this.repository.findByIdempotencyKey(idempotency.key);
    if (existing) return this.replay(existing, idempotency.requestHash);

    try {
      return { message: await this.create(request, idempotency), replayed: false };
    } catch (error) {
      const lostRace =
        error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
      if (!lostRace) throw error;
      const winner = await this.repository.findByIdempotencyKey(idempotency.key);
      if (!winner) throw error;
      return this.replay(winner, idempotency.requestHash);
    }
  }

  async listForReceiver(receiver: string, limit: number): Promise<MessageDto[]> {
    const messages = await this.repository.findByReceiver(receiver, limit);
    return messages.map(toMessageDto);
  }

  private async create(
    request: SendMessageRequest,
    idempotency: IdempotencyRecord | null,
  ): Promise<MessageDto> {
    const message = await this.repository.create(request, idempotency);
    try {
      await this.publisher.publish({ messageId: message.id });
    } catch (error) {
      this.logger.error(
        `Could not queue message ${message.id}`,
        error instanceof Error ? error.stack : String(error),
      );
      await this.repository.markFailed(message.id, 'queue_unavailable');
      throw new ServiceUnavailableException(
        'Message was saved but could not be queued; it has been marked as failed',
      );
    }
    return toMessageDto(message);
  }

  private replay(stored: StoredKey, requestHash: string): SendResult {
    if (stored.requestHash !== requestHash) {
      throw new UnprocessableEntityException(
        'Idempotency-Key was already used with a different request body',
      );
    }
    return { message: toMessageDto(stored.message), replayed: true };
  }

  private async expireIdempotencyKeys(): Promise<void> {
    const cutoff = new Date(Date.now() - this.config.idempotencyKeyTtlHours * HOUR_MS);
    try {
      const removed = await this.repository.deleteIdempotencyKeysOlderThan(cutoff);
      if (removed > 0) this.logger.log(`Expired ${removed} idempotency key(s)`);
    } catch (error) {
      this.logger.warn(`Idempotency key cleanup failed: ${String(error)}`);
    }
  }
}
