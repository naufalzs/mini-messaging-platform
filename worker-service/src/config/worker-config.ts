export const WORKER_CONFIG = Symbol('WORKER_CONFIG');

export interface WorkerConfig {
  databaseUrl: string;
  rabbitmqUrl: string;
  prefetch: number;
  minDelayMs: number;
  maxDelayMs: number;
  failureRate: number;
  maxAttempts: number;
  retryDelayMs: number;
}

function required(env: NodeJS.ProcessEnv, key: string): string {
  const value = env[key];
  if (!value) {
    throw new Error(`Missing required environment variable ${key}`);
  }
  return value;
}

function positiveInt(env: NodeJS.ProcessEnv, key: string, fallback: number): number {
  const value = env[key];
  if (!value) {
    return fallback;
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`Invalid positive integer for ${key}: ${value}`);
  }
  return num;
}

function rate(env: NodeJS.ProcessEnv, key: string, fallback: number): number {
  const value = env[key];
  if (!value) {
    return fallback;
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0 || num > 1) {
    throw new Error(`Invalid rate for ${key} (expected 0..1): ${value}`);
  }
  return num;
}

export function loadWorkerConfig(env: NodeJS.ProcessEnv = process.env): WorkerConfig {
  const config: WorkerConfig = {
    databaseUrl: required(env, 'DATABASE_URL'),
    rabbitmqUrl: required(env, 'RABBITMQ_URL'),
    prefetch: positiveInt(env, 'WORKER_PREFETCH', 5),
    minDelayMs: positiveInt(env, 'DELIVERY_MIN_DELAY_MS', 2000),
    maxDelayMs: positiveInt(env, 'DELIVERY_MAX_DELAY_MS', 5000),
    failureRate: rate(env, 'DELIVERY_FAILURE_RATE', 0.2),
    maxAttempts: positiveInt(env, 'MAX_DELIVERY_ATTEMPTS', 3),
    retryDelayMs: positiveInt(env, 'RETRY_DELAY_MS', 5000),
  };
  if (config.minDelayMs > config.maxDelayMs) {
    throw new Error('DELIVERY_MIN_DELAY_MS must not exceed DELIVERY_MAX_DELAY_MS');
  }
  return config;
}
