import { Module } from '@nestjs/common';
import { DeliverySimulator, RANDOM } from './delivery-simulator';
import { MessageProcessor } from './message.processor';
import { MessageRepository } from './message.repository';
import { SendJobConsumer } from './send-job.consumer';
import { StatusPublisher } from './status.publisher';

@Module({
  providers: [
    { provide: RANDOM, useValue: Math.random },
    DeliverySimulator,
    MessageRepository,
    StatusPublisher,
    MessageProcessor,
    SendJobConsumer,
  ],
})
export class ProcessingModule {}
