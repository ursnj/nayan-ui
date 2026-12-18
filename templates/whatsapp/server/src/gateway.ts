import { Logger } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { Auth } from './auth';
import { Chat, ChatError } from './chat';
import { allowedOrigin } from './config';
import { RateLimit, record } from './validation';

const channel = (account: string) => 'account:' + account;

@WebSocketGateway({
  transports: ['websocket'],
  maxHttpBufferSize: 16 * 1024,
  allowRequest: (request: { headers: { origin?: string } }, callback: (error: string | null, allowed: boolean) => void) => {
    callback(null, allowedOrigin(request.headers.origin));
  }
})
export class ChatGateway {
  @WebSocketServer() private server!: Server;
  private readonly attempts = new RateLimit();
  private readonly actions = new RateLimit();
  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private readonly auth: Auth,
    private readonly chat: Chat
  ) {}

  afterInit(server: Server) {
    server.use((socket, next) => {
      if (!this.attempts.allow(socket.handshake.address, 240)) return next(new Error('TOO_MANY_CONNECTIONS'));
      this.auth
        .authenticate(socket.handshake.auth.token)
        .then(async (session) => {
          if (!session) return next(new Error('UNAUTHORIZED'));
          await socket.join([channel(session.id), 'session:' + session.key]);
          next();
        })
        .catch(() => next(new Error('SERVICE_UNAVAILABLE')));
    });
  }

  disconnectSession(key: string) {
    this.server.in('session:' + key).disconnectSockets(true);
  }

  private async act<T>(socket: Socket, action: (account: string) => Promise<T>) {
    try {
      const session = await this.auth.authenticate(socket.handshake.auth.token);
      if (!session) {
        setImmediate(() => socket.disconnect(true));
        return { ok: false, code: 'UNAUTHORIZED', error: 'Sign in again.' };
      }
      if (!this.actions.allow(session.id, 180)) return { ok: false, code: 'RATE_LIMIT', error: 'Try again shortly.' };
      return { ok: true, data: await action(session.id) };
    } catch (error) {
      if (error instanceof ChatError) return { ok: false, code: 'REJECTED', error: error.message };
      this.logger.error('Chat event failed to complete.');
      return { ok: false, code: 'UNAVAILABLE', error: 'The server is temporarily unavailable.' };
    }
  }

  @SubscribeMessage('chat:sync')
  sync(@ConnectedSocket() socket: Socket, @MessageBody() data: unknown) {
    return this.act(socket, (account) => this.chat.sync(account, data));
  }

  @SubscribeMessage('chat:send')
  send(@ConnectedSocket() socket: Socket, @MessageBody() data: unknown) {
    return this.act(socket, async (account) => {
      const saved = await this.chat.send(account, data);
      this.server.to(saved.members.map(channel)).emit('chat:changed');
      return saved.message;
    });
  }

  @SubscribeMessage('chat:create')
  create(@ConnectedSocket() socket: Socket, @MessageBody() data: unknown) {
    return this.act(socket, async (account) => {
      const result = await this.chat.create(account, data);
      this.server.to(result.members.map(channel)).emit('chat:changed');
      return { roomId: result.roomId };
    });
  }

  @SubscribeMessage('chat:typing')
  typing(@ConnectedSocket() socket: Socket, @MessageBody() data: unknown) {
    return this.act(socket, async (account) => {
      const { roomId } = record(data);
      const members = await this.chat.members(account, roomId);
      this.server.to(members.filter((member) => member !== account).map(channel)).volatile.emit('chat:typing', { roomId, account });
    });
  }
}
