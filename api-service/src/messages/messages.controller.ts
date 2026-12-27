import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpStatus,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import {
  IDEMPOTENCY_KEY_HEADER,
  IDEMPOTENCY_KEY_PATTERN,
  IDEMPOTENT_REPLAY_HEADER,
  type MessageDto,
} from '@messaging/shared';
import type { Response } from 'express';
import { CreateMessageDto } from './dto/create-message.dto';
import { ListMessagesQuery } from './dto/list-messages.query';
import { MessagesService } from './messages.service';

@Controller('messages')
export class MessagesController {
  constructor(private readonly messages: MessagesService) {}

  @Post()
  async send(
    @Body() body: CreateMessageDto,
    @Headers(IDEMPOTENCY_KEY_HEADER) idempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    if (idempotencyKey !== undefined && !IDEMPOTENCY_KEY_PATTERN.test(idempotencyKey)) {
      throw new BadRequestException(
        'Idempotency-Key must be 1-255 printable ASCII characters without spaces',
      );
    }

    const { message, replayed } = await this.messages.send(body, idempotencyKey ?? null);
    res.status(replayed ? HttpStatus.OK : HttpStatus.CREATED);
    if (replayed) res.setHeader(IDEMPOTENT_REPLAY_HEADER, 'true');
    return message;
  }

  @Get()
  list(@Query() query: ListMessagesQuery): Promise<MessageDto[]> {
    return this.messages.listForReceiver(query.receiver, query.limit);
  }
}
