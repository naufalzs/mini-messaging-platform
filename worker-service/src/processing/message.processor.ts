import { Injectable } from '@nestjs/common';
import { toStatusEvent } from '@messaging/database';
import type { SendMessageJob } from '@messaging/shared';
import { DeliverySimulator } from './delivery-simulator';
import { MessageRepository } from './message.repository';
import { StatusPublisher } from './status.publisher';

export type ProcessResult = 'sent' | 'failed' | 'skipped';

@Injectable()
export class MessageProcessor {
  constructor(
    private readonly repository: MessageRepository,
    private readonly simulator: DeliverySimulator,
    private readonly statusPublisher: StatusPublisher,
  ) {}

  async process(job: SendMessageJob): Promise<ProcessResult> {
    const claimed = await this.repository.claim(job.messageId);

    if (!claimed) {
      return 'skipped';
    }

    await this.statusPublisher.publish(toStatusEvent(claimed));

    const outcome = await this.simulator.deliver();

    const completed = await this.repository.complete(job.messageId, outcome);

    if (!completed) {
      return 'skipped';
    }

    await this.statusPublisher.publish(toStatusEvent(completed));

    return outcome.status;
  }
}
