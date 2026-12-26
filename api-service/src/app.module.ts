import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { PrismaModule } from './prisma/prisma.module';
import { RabbitMQModule } from './rabbitmq/rabbitmq.module';

@Module({ imports: [ConfigModule, PrismaModule, RabbitMQModule] })
export class AppModule {}
