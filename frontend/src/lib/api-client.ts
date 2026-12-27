import {
  IDEMPOTENCY_KEY_HEADER,
  type ApiErrorBody,
  type MessageDto,
  type SendMessageRequest,
} from '@messaging/shared';
import axios, { isAxiosError } from 'axios';
import { API_URL } from './config';

const http = axios.create({
  baseURL: API_URL,
  headers: { 'content-type': 'application/json' },
  timeout: 10_000,
});

export async function sendMessage(
  input: SendMessageRequest,
  idempotencyKey: string,
): Promise<MessageDto> {
  const { data } = await http.post<MessageDto>('/messages', input, {
    headers: { [IDEMPOTENCY_KEY_HEADER]: idempotencyKey },
  });
  return data;
}

export async function listMessages(receiver: string, signal?: AbortSignal): Promise<MessageDto[]> {
  const { data } = await http.get<MessageDto[]>('/messages', { params: { receiver }, signal });
  return data;
}

export function errorMessages(error: unknown): string[] {
  if (!isAxiosError<ApiErrorBody>(error)) return ['Something went wrong'];
  if (!error.response) return ['Cannot reach the API service'];
  const message = error.response.data?.message ?? error.message;
  return Array.isArray(message) ? message : [message];
}
