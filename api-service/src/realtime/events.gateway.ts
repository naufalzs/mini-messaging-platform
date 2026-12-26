import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import {
  isValidPhone,
  PHONE_HINT,
  receiverRoom,
  WS_EVENTS,
  type MessageStatusEvent,
  type SubscribeAck,
  type SubscribePayload,
} from '@messaging/shared';
import type { Server, Socket } from 'socket.io';

@WebSocketGateway()
export class EventsGateway {
  @WebSocketServer()
  private readonly server: Server;

  @SubscribeMessage(WS_EVENTS.subscribe)
  async subscribe(
    @ConnectedSocket() socket: Socket,
    @MessageBody() payload: Partial<SubscribePayload> | undefined,
  ): Promise<SubscribeAck> {
    const receiver = payload?.receiver;
    if (!isValidPhone(receiver)) {
      return { ok: false, error: `receiver must be ${PHONE_HINT}` };
    }
    await socket.join(receiverRoom(receiver));
    return { ok: true };
  }

  @SubscribeMessage(WS_EVENTS.unsubscribe)
  async unsubscribe(
    @ConnectedSocket() socket: Socket,
    @MessageBody() payload: Partial<SubscribePayload> | undefined,
  ): Promise<SubscribeAck> {
    const receiver = payload?.receiver;
    if (!isValidPhone(receiver)) {
      return { ok: false, error: `receiver must be ${PHONE_HINT}` };
    }
    await socket.leave(receiverRoom(receiver));
    return { ok: true };
  }

  broadcastStatus(event: MessageStatusEvent): void {
    this.server.to(receiverRoom(event.receiver)).emit(WS_EVENTS.status, event);
  }
}
