import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { RabbitMQService } from './rabbitmq.service';

@Global()
@Module({
  providers: [PrismaService, RabbitMQService],
  exports: [PrismaService, RabbitMQService],
})
export class InfrastructureModule {}
