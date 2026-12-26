import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { PrismaModule } from './prisma/prisma.module';
import { RabbitMQModule } from './rabbitmq/rabbitmq.module';
import { MessagesModule } from './messages/messages.module';

@Module({ imports: [ConfigModule, PrismaModule, RabbitMQModule, MessagesModule] })
export class AppModule {}
