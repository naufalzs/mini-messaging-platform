import { Inject, Injectable } from '@nestjs/common';
import { toStatusEvent } from '@messaging/database';
import type { FailureReason, SendMessageJob } from '@messaging/shared';
import { WORKER_CONFIG, type WorkerConfig } from '../config/worker-config';
import { DeliverySimulator, RETRYABLE, type DeliveryFailure } from './delivery-simulator';
import { MessageRepository } from './message.repository';
import { StatusPublisher } from './status.publisher';

export type ProcessResult =
  | { kind: 'sent' }
  | { kind: 'failed'; reason: DeliveryFailure }
  | { kind: 'retry'; reason: DeliveryFailure }
  | { kind: 'exhausted'; reason: DeliveryFailure }
  | { kind: 'skipped' };

@Injectable()
export class MessageProcessor {
  constructor(
    private readonly repository: MessageRepository,
    private readonly simulator: DeliverySimulator,
    private readonly statusPublisher: StatusPublisher,
    @Inject(WORKER_CONFIG) private readonly config: WorkerConfig,
  ) {}

  async process(job: SendMessageJob, attempt: number): Promise<ProcessResult> {
    const claimed = await this.repository.claim(job.messageId);

    if (!claimed) {
      return { kind: 'skipped' };
    }

    await this.statusPublisher.publish(toStatusEvent(claimed));

    const outcome = await this.simulator.deliver();
    const retryable = outcome.status === 'failed' && RETRYABLE[outcome.reason];

    if (outcome.status === 'failed' && retryable && attempt < this.config.maxAttempts) {
      const pending = await this.repository.recordRetry(job.messageId, outcome.reason);

      if (!pending) {
        return { kind: 'skipped' };
      }

      await this.statusPublisher.publish(toStatusEvent(pending));

      return { kind: 'retry', reason: outcome.reason };
    }

    const completed = await this.repository.complete(job.messageId, outcome);

    if (!completed) {
      return { kind: 'skipped' };
    }

    await this.statusPublisher.publish(toStatusEvent(completed));

    if (outcome.status === 'sent') {
      return { kind: 'sent' };
    }

    return retryable
      ? { kind: 'exhausted', reason: outcome.reason }
      : { kind: 'failed', reason: outcome.reason };
  }

  async giveUp(messageId: string, reason: FailureReason): Promise<void> {
    const failed = await this.repository.markFailed(messageId, reason);

    if (failed) {
      await this.statusPublisher.publish(toStatusEvent(failed));
    }
  }
}
