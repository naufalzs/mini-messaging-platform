import { BeforeApplicationShutdown, Injectable } from '@nestjs/common';
import { TOPOLOGY, type MessageStatusEvent } from '@messaging/shared';
import type { ChannelWrapper } from 'amqp-connection-manager';
import type { ConfirmChannel } from 'amqplib';
import { RabbitMQService } from '../infrastructure/rabbitmq.service';

@Injectable()
export class StatusPublisher implements BeforeApplicationShutdown {
  private readonly channel: ChannelWrapper;

  constructor(rabbitmq: RabbitMQService) {
    this.channel = rabbitmq.createChannel('status-publisher', async (channel: ConfirmChannel) => {
      const { name, type, options } = TOPOLOGY.statusExchange;
      await channel.assertExchange(name, type, options);
    });
  }

  async publish(event: MessageStatusEvent): Promise<void> {
    await this.channel.publish(TOPOLOGY.statusExchange.name, '', event, {
      contentType: 'application/json',
    });
  }

  async beforeApplicationShutdown(): Promise<void> {
    await this.channel.close();
  }
}
