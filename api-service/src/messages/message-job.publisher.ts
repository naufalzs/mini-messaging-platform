import { BeforeApplicationShutdown, Inject, Injectable } from '@nestjs/common';
import { TOPOLOGY, type SendMessageJob } from '@messaging/shared';
import type { ChannelWrapper } from 'amqp-connection-manager';
import type { ConfirmChannel } from 'amqplib';
import { API_CONFIG, type ApiConfig } from '../config/api-config';
import { RabbitMQService } from '../infrastructure/rabbitmq.service';

@Injectable()
export class MessageJobPublisher implements BeforeApplicationShutdown {
  private readonly channel: ChannelWrapper;

  constructor(rabbitmq: RabbitMQService, @Inject(API_CONFIG) config: ApiConfig) {
    this.channel = rabbitmq.createChannel(
      'message-job-publisher',
      async (channel: ConfirmChannel) => {
        await channel.assertQueue(TOPOLOGY.sendQueue.name, TOPOLOGY.sendQueue.options);
      },
      config.publishTimeoutMs,
    );
  }

  async publish(job: SendMessageJob): Promise<void> {
    await this.channel.sendToQueue(TOPOLOGY.sendQueue.name, job, {
      persistent: true,
      contentType: 'application/json',
    });
  }

  async beforeApplicationShutdown(): Promise<void> {
    await this.channel.close();
  }
}
