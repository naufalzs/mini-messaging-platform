import { BeforeApplicationShutdown, Injectable, Logger } from '@nestjs/common';
import { MessageStatusEventSchema, parseJson, TOPOLOGY } from '@messaging/shared';
import type { ChannelWrapper } from 'amqp-connection-manager';
import type { ConfirmChannel, ConsumeMessage } from 'amqplib';
import { RabbitMQService } from '../infrastructure/rabbitmq.service';
import { EventsGateway } from './events.gateway';

@Injectable()
export class StatusEventsConsumer implements BeforeApplicationShutdown {
  private readonly logger = new Logger(StatusEventsConsumer.name);
  private readonly channel: ChannelWrapper;

  constructor(
    rabbitmq: RabbitMQService,
    private readonly gateway: EventsGateway,
  ) {
    this.channel = rabbitmq.createChannel('status-events-consumer', (channel: ConfirmChannel) =>
      this.setup(channel),
    );
  }

  private async setup(channel: ConfirmChannel): Promise<void> {
    const { name, type, options } = TOPOLOGY.statusExchange;
    await channel.assertExchange(name, type, options);

    const { queue } = await channel.assertQueue('', { exclusive: true, autoDelete: true });
    await channel.bindQueue(queue, name, '');

    await channel.consume(queue, (message) => this.handle(message), { noAck: true });
  }

  private handle(message: ConsumeMessage | null): void {
    if (!message) return;
    const event = parseJson(MessageStatusEventSchema, message.content.toString());
    if (!event) {
      this.logger.warn('Dropped malformed status event');
      return;
    }
    this.gateway.broadcastStatus(event);
  }

  async beforeApplicationShutdown(): Promise<void> {
    await this.channel.close();
  }
}
