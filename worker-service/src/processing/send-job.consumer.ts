import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { parseJson, SendMessageJobSchema, TOPOLOGY } from '@messaging/shared';
import type { ChannelWrapper } from 'amqp-connection-manager';
import type { ConfirmChannel, ConsumeMessage } from 'amqplib';
import { WORKER_CONFIG, type WorkerConfig } from '../config/worker-config';
import { RabbitMQService } from '../infrastructure/rabbitmq.service';
import { MessageProcessor } from './message.processor';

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
    const { name, options } = TOPOLOGY.sendQueue;
    await channel.assertQueue(name, options);
    await channel.prefetch(this.config.prefetch);
    await channel.consume(name, (message) => message && this.track(this.handle(message)), {
      noAck: false,
    });
    this.logger.log(`Consuming ${name} with prefetch ${this.config.prefetch}`);
  }

  private track(task: Promise<void>): void {
    this.inFlight.add(task);
    void task.finally(() => this.inFlight.delete(task));
  }

  private async handle(message: ConsumeMessage): Promise<void> {
    const job = parseJson(SendMessageJobSchema, message.content.toString());
    if (!job) {
      this.logger.warn('Rejected malformed job');
      this.channel.nack(message, false, false);
      return;
    }
    try {
      const result = await this.processor.process(job);
      this.logger.log(`Message ${job.messageId}: ${result}`);
      this.channel.ack(message);
    } catch (error) {
      this.logger.error(
        `Message ${job.messageId} could not be processed`,
        error instanceof Error ? error.stack : String(error),
      );
      this.channel.nack(message, false, false);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel.cancelAll();
    this.logger.log(`Draining ${this.inFlight.size} in-flight job(s)`);
    await Promise.allSettled(this.inFlight);
  }
}
