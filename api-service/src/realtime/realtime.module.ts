import { Module } from '@nestjs/common';
import { EventsGateway } from './events.gateway';
import { StatusEventsConsumer } from './status-events.consumer';

@Module({
  providers: [EventsGateway, StatusEventsConsumer],
})
export class RealtimeModule {}
