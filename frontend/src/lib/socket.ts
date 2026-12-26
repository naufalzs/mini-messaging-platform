import { io, type Socket } from 'socket.io-client';
import { API_URL } from './config';

let socket: Socket | null = null;

export function getSocket(): Socket {
  socket ??= io(API_URL, { transports: ['websocket'] });
  return socket;
}
