import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import type { MessageDto } from '@messaging/shared';
import { CreateMessageDto } from './dto/create-message.dto';
import { ListMessagesQuery } from './dto/list-messages.query';
import { MessagesService } from './messages.service';

@Controller('messages')
export class MessagesController {
  constructor(private readonly messages: MessagesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  send(@Body() body: CreateMessageDto): Promise<MessageDto> {
    return this.messages.send(body);
  }

  @Get()
  list(@Query() query: ListMessagesQuery): Promise<MessageDto[]> {
    return this.messages.listForReceiver(query.receiver, query.limit);
  }
}
