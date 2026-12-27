export const API_CONFIG = Symbol('API_CONFIG');

export interface ApiConfig {
  port: number;
  databaseUrl: string;
  rabbitmqUrl: string;
  corsOrigins: string[];
  publishTimeoutMs: number;
  idempotencyKeyTtlHours: number;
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

export function loadApiConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  return {
    port: positiveInt(env, 'PORT', 3011),
    databaseUrl: required(env, 'DATABASE_URL'),
    rabbitmqUrl: required(env, 'RABBITMQ_URL'),
    corsOrigins: (env['CORS_ORIGINS'] || 'http://localhost:3000')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    publishTimeoutMs: positiveInt(env, 'PUBLISH_TIMEOUT_MS', 5000),
    idempotencyKeyTtlHours: positiveInt(env, 'IDEMPOTENCY_KEY_TTL_HOURS', 24),
  };
}
