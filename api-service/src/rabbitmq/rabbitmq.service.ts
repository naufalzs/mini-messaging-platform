import { Inject, Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import amqp, {
  type AmqpConnectionManager,
  type ChannelWrapper,
  type SetupFunc,
} from 'amqp-connection-manager';
import { API_CONFIG, type ApiConfig } from '../config/api-config';

@Injectable()
export class RabbitMQService implements OnApplicationShutdown {
  private readonly logger = new Logger(RabbitMQService.name);
  private readonly connection: AmqpConnectionManager;

  constructor(@Inject(API_CONFIG) config: ApiConfig) {
    this.connection = amqp.connect([config.rabbitmqUrl]);
    this.connection.on('connect', () => this.logger.log('Connected to RabbitMQ'));
    this.connection.on('disconnect', ({ err }) =>
      this.logger.warn(`Disconnected from RabbitMQ: ${err?.message ?? 'Unknown reason'}`),
    );
    this.connection.on('connectFailed', ({ err }) =>
      this.logger.warn(`RabbitMQ connection attempt failed: ${err.message}`),
    );
  }

  createChannel(name: string, setup: SetupFunc, publishTimeoutMs?: number): ChannelWrapper {
    const channel = this.connection.createChannel({
      name,
      setup,
      json: true,
      publishTimeout: publishTimeoutMs,
    });
    channel.on('error', (error: unknown) =>
      this.logger.warn(
        `Channel ${name} setup failed, will retry on reconnect: ${error instanceof Error ? error.message : String(error)}`,
      ),
    );

    return channel;
  }

  isConnected(): boolean {
    return this.connection.isConnected();
  }

  async onApplicationShutdown(): Promise<void> {
    await this.connection.close();
  }
}
