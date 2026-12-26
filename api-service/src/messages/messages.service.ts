import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { toMessageDto } from '@messaging/database';
import type { MessageDto, SendMessageRequest } from '@messaging/shared';
import { MessageJobPublisher } from './message-job.publisher';
import { MessagesRepository } from './messages.repository';

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(
    private readonly repository: MessagesRepository,
    private readonly publisher: MessageJobPublisher,
  ) {}

  async send(request: SendMessageRequest): Promise<MessageDto> {
    const message = await this.repository.create(request);
    try {
      await this.publisher.publish({ messageId: message.id });
    } catch (error) {
      this.logger.error(
        `Could not queue message ${message.id}`,
        error instanceof Error ? error.stack : String(error),
      );
      await this.repository.markFailed(message.id, 'queue_unavailable');
      throw new ServiceUnavailableException(
        'Message was saved but could not be queued; it has been marked as failed',
      );
    }
    return toMessageDto(message);
  }

  async listForReceiver(receiver: string, limit: number): Promise<MessageDto[]> {
    const messages = await this.repository.findByReceiver(receiver, limit);
    return messages.map(toMessageDto);
  }
}
