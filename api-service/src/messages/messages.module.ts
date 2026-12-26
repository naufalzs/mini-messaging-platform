import { Module } from '@nestjs/common';
import { MessageJobPublisher } from './message-job.publisher';
import { MessagesController } from './messages.controller';
import { MessagesRepository } from './messages.repository';
import { MessagesService } from './messages.service';

@Module({
  controllers: [MessagesController],
  providers: [MessagesService, MessagesRepository, MessageJobPublisher],
})
export class MessagesModule {}
