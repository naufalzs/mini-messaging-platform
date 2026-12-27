import { Inject, Injectable } from '@nestjs/common';
import type { FailureReason } from '@messaging/shared';
import { setTimeout as sleep } from 'node:timers/promises';
import { WORKER_CONFIG, type WorkerConfig } from '../config/worker-config';

export const RANDOM = Symbol('RANDOM');

export const DELIVERY_FAILURES = [
  'carrier_timeout',
  'recipient_unreachable',
  'invalid_number',
] as const satisfies readonly FailureReason[];

export type DeliveryFailure = (typeof DELIVERY_FAILURES)[number];

export type DeliveryOutcome = { status: 'sent' } | { status: 'failed'; reason: DeliveryFailure };

export const RETRYABLE: Record<DeliveryFailure, boolean> = {
  carrier_timeout: true,
  recipient_unreachable: true,
  invalid_number: false,
};

@Injectable()
export class DeliverySimulator {
  constructor(
    @Inject(WORKER_CONFIG) private readonly config: WorkerConfig,
    @Inject(RANDOM) private readonly random: () => number,
  ) {}

  async deliver(): Promise<DeliveryOutcome> {
    await sleep(
      this.config.minDelayMs +
        Math.round(this.random() * (this.config.maxDelayMs - this.config.minDelayMs)),
    );

    if (this.random() >= this.config.failureRate) {
      return { status: 'sent' };
    }

    const reason = DELIVERY_FAILURES[Math.floor(this.random() * DELIVERY_FAILURES.length)];
    return { status: 'failed', reason };
  }
}
