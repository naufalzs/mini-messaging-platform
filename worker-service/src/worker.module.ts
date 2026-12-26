import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { InfrastructureModule } from './infrastructure/infrastructure.module';
import { ProcessingModule } from './processing/processing.module';

@Module({
  imports: [ConfigModule, InfrastructureModule, ProcessingModule],
})
export class WorkerModule {}
