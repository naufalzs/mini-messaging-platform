import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Prisma } from '@messaging/database';
import {
  ATTEMPT_HEADER,
  DEAD_LETTER_REASON_HEADER,
  parseJson,
  SendMessageJobSchema,
  TOPOLOGY,
  type SendMessageJob,
} from '@messaging/shared';
import type { ChannelWrapper } from 'amqp-connection-manager';
import type { ConfirmChannel, ConsumeMessage } from 'amqplib';
import { WORKER_CONFIG, type WorkerConfig } from '../config/worker-config';
import { RabbitMQService } from '../infrastructure/rabbitmq.service';
import { MessageProcessor } from './message.processor';

const TRANSIENT_DB_ERROR_CODES: Record<string, true> = {
  P1001: true,
  P1002: true,
  P1008: true,
  P1017: true,
};

function isDatabaseUnavailable(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientInitializationError ||
    (error instanceof Prisma.PrismaClientKnownRequestError &&
      TRANSIENT_DB_ERROR_CODES[error.code] === true)
  );
}

@Injectable()
export class SendJobConsumer implements OnModuleDestroy {
  private readonly logger = new Logger(SendJobConsumer.name);
  private readonly channel: ChannelWrapper;
  private readonly inFlight = new Set<Promise<void>>();

  constructor(
    rabbitmq: RabbitMQService,
    private readonly processor: MessageProcessor,
    @Inject(WORKER_CONFIG) private readonly config: WorkerConfig,
  ) {
    this.channel = rabbitmq.createChannel('send-job-consumer', (channel: ConfirmChannel) =>
      this.setup(channel),
    );
  }

  private async setup(channel: ConfirmChannel): Promise<void> {
    const { sendQueue, retryQueue, deadLetterQueue } = TOPOLOGY;
    await channel.assertQueue(deadLetterQueue.name, deadLetterQueue.options);
    await channel.assertQueue(retryQueue.name, retryQueue.options);
    await channel.assertQueue(sendQueue.name, sendQueue.options);
    await channel.prefetch(this.config.prefetch);
    await channel.consume(
      sendQueue.name,
      (message) => message && this.track(this.handle(message)),
      { noAck: false },
    );
    this.logger.log(`Consuming ${sendQueue.name} with prefetch ${this.config.prefetch}`);
  }

  private track(task: Promise<void>): void {
    this.inFlight.add(task);
    void task.finally(() => this.inFlight.delete(task));
  }

  private async handle(message: ConsumeMessage): Promise<void> {
    const rawAttempt = Number(message.properties.headers?.[ATTEMPT_HEADER] ?? 1);
    const attempt = Number.isInteger(rawAttempt) && rawAttempt > 0 ? rawAttempt : 1;
    const job = parseJson(SendMessageJobSchema, message.content.toString());

    if (!job) {
      this.logger.warn('Malformed job, moving it to the dead-letter queue');
      await this.deadLetter(message, message.content.toString(), attempt, 'malformed_job');
      return;
    }

    const label = `Message ${job.messageId} (attempt ${attempt}/${this.config.maxAttempts})`;

    try {
      const result = await this.processor.process(job, attempt);

      switch (result.kind) {
        case 'retry':
          await this.scheduleRetry(job, attempt + 1);
          this.logger.warn(`${label}: ${result.reason}, retrying in ${this.config.retryDelayMs}ms`);
          this.channel.ack(message);
          return;
        case 'exhausted':
          this.logger.warn(`${label}: ${result.reason}, no attempts left`);
          await this.deadLetter(message, job, attempt, `retries_exhausted:${result.reason}`);
          return;
        case 'failed':
          this.logger.log(`${label}: failed, ${result.reason} is not retryable`);
          this.channel.ack(message);
          return;
        case 'sent':
        case 'skipped':
          this.logger.log(`${label}: ${result.kind}`);
          this.channel.ack(message);
          return;
      }
    } catch (error) {
      if (isDatabaseUnavailable(error)) {
        this.logger.warn(
          `${label}: database unavailable, retrying in ${this.config.retryDelayMs}ms without using an attempt`,
        );
        await this.retryOrRequeue(message, job, attempt);
        return;
      }
      this.logger.error(
        `${label} could not be processed`,
        error instanceof Error ? error.stack : String(error),
      );
      await this.recover(message, job, attempt);
    }
  }

  private async recover(message: ConsumeMessage, job: SendMessageJob, attempt: number) {
    if (attempt < this.config.maxAttempts) {
      await this.retryOrRequeue(message, job, attempt + 1);
      return;
    }

    await this.processor
      .giveUp(job.messageId, 'processing_error')
      .catch((error: unknown) =>
        this.logger.error(
          `Could not mark message ${job.messageId} as failed`,
          error instanceof Error ? error.stack : String(error),
        ),
      );
    await this.deadLetter(message, job, attempt, 'processing_error');
  }

  private async retryOrRequeue(message: ConsumeMessage, job: SendMessageJob, nextAttempt: number) {
    try {
      await this.scheduleRetry(job, nextAttempt);
      this.channel.ack(message);
    } catch {
      this.channel.nack(message, false, true);
    }
  }

  private async scheduleRetry(job: SendMessageJob, nextAttempt: number): Promise<void> {
    await this.channel.sendToQueue(TOPOLOGY.retryQueue.name, job, {
      persistent: true,
      contentType: 'application/json',
      expiration: String(this.config.retryDelayMs),
      headers: { [ATTEMPT_HEADER]: nextAttempt },
    });
  }

  private async deadLetter(
    message: ConsumeMessage,
    body: SendMessageJob | string,
    attempt: number,
    reason: string,
  ) {
    try {
      await this.channel.sendToQueue(TOPOLOGY.deadLetterQueue.name, body, {
        persistent: true,
        contentType: 'application/json',
        headers: {
          ...message.properties.headers,
          [ATTEMPT_HEADER]: attempt,
          [DEAD_LETTER_REASON_HEADER]: reason,
        },
      });
      this.channel.ack(message);
    } catch (error) {
      this.logger.error(
        'Could not move job to the dead-letter queue, requeueing it',
        error instanceof Error ? error.stack : String(error),
      );
      this.channel.nack(message, false, true);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel.cancelAll();
    this.logger.log(`Draining ${this.inFlight.size} in-flight job(s)`);
    await Promise.allSettled(this.inFlight);
  }
}
