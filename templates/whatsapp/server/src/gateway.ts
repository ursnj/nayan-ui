import { Logger } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { Auth, cookieToken } from './auth';
import { Chat, ChatError } from './chat';
import { allowedOrigin } from './config';
import { RateLimit, record } from './validation';
import { Social } from './social';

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
  private readonly online = new Map<string, number>();
  private readonly expiry = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(
    private readonly auth: Auth,
    private readonly chat: Chat,
    private readonly social: Social
  ) {}

  afterInit(server: Server) {
    server.use((socket, next) => {
      if (!this.attempts.allow(socket.handshake.address, 240)) return next(new Error('TOO_MANY_CONNECTIONS'));
      this.auth
        .authenticate(socket.handshake.auth.token ?? cookieToken(socket.handshake.headers.cookie))
        .then(async (session) => {
          if (!session) return next(new Error('UNAUTHORIZED'));
          await socket.join([channel(session.id), 'session:' + session.key]);
          socket.data.account = session.id;
          socket.data.expiresAt = session.expiresAt;
          next();
        })
        .catch(() => next(new Error('SERVICE_UNAVAILABLE')));
    });
  }

  handleConnection(socket: Socket) {
    const { account, expiresAt } = socket.data;
    if (typeof account !== 'string') return;
    const active = this.online.get(account) ?? 0;
    this.online.set(account, active + 1);
    this.expiry.set(
      socket.id,
      setTimeout(() => socket.disconnect(true), Math.max(0, expiresAt - Date.now()))
    );
    if (!active) void this.notifyPresence(account);
  }

  handleDisconnect(socket: Socket) {
    clearTimeout(this.expiry.get(socket.id));
    this.expiry.delete(socket.id);
    const account = socket.data.account;
    const active = this.online.get(account) ?? 0;
    if (active > 1) this.online.set(account, active - 1);
    else if (active === 1) {
      this.online.delete(account);
      void this.notifyPresence(account);
    }
  }

  private async notifyPresence(account: string) {
    try {
      const peers = await this.chat.peers(account);
      if (peers.length) this.server.to(peers.map(channel)).emit('chat:presence', { account, online: this.online.has(account) });
    } catch {
      this.logger.warn('Presence update could not be delivered.');
    }
  }

  disconnectSession(key: string) {
    this.server.in('session:' + key).disconnectSockets(true);
  }

  private async act<T>(socket: Socket, action: (account: string) => Promise<T>) {
    try {
      const session = await this.auth.authenticate(socket.handshake.auth.token ?? cookieToken(socket.handshake.headers.cookie));
      if (!session) {
        setImmediate(() => socket.disconnect(true));
        return { ok: false, code: 'UNAUTHORIZED', error: 'Sign in again.' };
      }
      if (!this.actions.allow(session.id, 360)) return { ok: false, code: 'RATE_LIMIT', error: 'Try again shortly.' };
      return { ok: true, data: await action(session.id) };
    } catch (error) {
      if (error instanceof ChatError) return { ok: false, code: 'REJECTED', error: error.message };
      this.logger.error('Chat event failed to complete.');
      return { ok: false, code: 'UNAVAILABLE', error: 'The server is temporarily unavailable.' };
    }
  }

  @SubscribeMessage('chat:list')
  list(@ConnectedSocket() socket: Socket) {
    return this.act(socket, async (account) => {
      const rooms = await this.chat.list(account);
      return rooms.map((room) => ({
        ...room,
        members: room.members.map((member: { id: string }) => ({ ...member, online: this.online.has(member.id) }))
      }));
    });
  }

  @SubscribeMessage('chat:history')
  history(@ConnectedSocket() socket: Socket, @MessageBody() data: unknown) {
    return this.act(socket, (account) => this.chat.history(account, data));
  }

  @SubscribeMessage('chat:directory')
  directory(@ConnectedSocket() socket: Socket, @MessageBody() data: unknown) {
    return this.act(socket, (account) => this.chat.directory(account, data));
  }

  @SubscribeMessage('account:update')
  updateProfile(@ConnectedSocket() socket: Socket, @MessageBody() data: unknown) {
    return this.act(socket, async (account) => {
      const profile = await this.chat.updateProfile(account, data);
      const peers = await this.chat.peers(account);
      this.server.to([account, ...peers].map(channel)).emit('account:changed', profile);
      return profile;
    });
  }

  @SubscribeMessage('chat:read')
  read(@ConnectedSocket() socket: Socket, @MessageBody() data: unknown) {
    return this.act(socket, async (account) => {
      const result = await this.chat.read(account, data);
      if (result.updated) this.server.to(result.members.map(channel)).emit('chat:changed', { roomId: result.roomId });
      return result.updated;
    });
  }

  @SubscribeMessage('chat:sync')
  sync(@ConnectedSocket() socket: Socket, @MessageBody() data: unknown) {
    return this.act(socket, (account) => this.chat.sync(account, data));
  }

  @SubscribeMessage('chat:send')
  send(@ConnectedSocket() socket: Socket, @MessageBody() data: unknown) {
    return this.act(socket, async (account) => {
      const saved = await this.chat.send(account, data);
      await this.social.recordChat(account, saved.members, saved.message);
      this.server.to(saved.members.map(channel)).emit('chat:changed', { roomId: saved.message.roomId, message: saved.message });
      this.server.to(saved.members.map(channel)).emit('social:activity');
      return saved.message;
    });
  }

  @SubscribeMessage('social:feed')
  feed(@ConnectedSocket() socket: Socket, @MessageBody() data: unknown) {
    return this.act(socket, (account) => this.social.snapshot(account, data));
  }

  @SubscribeMessage('social:communities')
  communities(@ConnectedSocket() socket: Socket) {
    return this.act(socket, (account) => this.social.communities(account));
  }

  @SubscribeMessage('social:activity')
  activity(@ConnectedSocket() socket: Socket) {
    return this.act(socket, (account) => this.social.activity(account));
  }

  @SubscribeMessage('social:comments')
  comments(@ConnectedSocket() socket: Socket, @MessageBody() data: unknown) {
    return this.act(socket, () => this.social.comments(data));
  }

  @SubscribeMessage('social:change')
  changeSocial(@ConnectedSocket() socket: Socket, @MessageBody() payload: unknown) {
    return this.act(socket, async (account) => {
      const { action, data } = record(payload);
      switch (action) {
        case 'post': {
          const result = await this.social.post(account, data);
          this.server.emit('social:changed');
          return result;
        }
        case 'like':
        case 'comment': {
          const recipient = action === 'like' ? await this.social.like(account, data) : await this.social.comment(account, data);
          this.server.to(channel(recipient)).emit('social:activity');
          this.server.emit('social:changed');
          return true;
        }
        case 'create-community': {
          const result = await this.social.createCommunity(account, data);
          this.server.emit('social:communities-changed');
          return result;
        }
        case 'join': {
          const result = await this.social.join(account, data);
          this.server.emit('social:communities-changed');
          return result;
        }
        case 'seen':
          await this.social.markSeen(account);
          this.server.to(channel(account)).emit('social:activity');
          return true;
        default:
          throw new ChatError('Unknown action.');
      }
    });
  }

  @SubscribeMessage('chat:create')
  create(@ConnectedSocket() socket: Socket, @MessageBody() data: unknown) {
    return this.act(socket, async (account) => {
      const result = await this.chat.create(account, data);
      this.server.to(result.members.map(channel)).emit('chat:changed', { roomId: result.roomId });
      return { roomId: result.roomId };
    });
  }

  @SubscribeMessage('chat:edit')
  edit(@ConnectedSocket() socket: Socket, @MessageBody() data: unknown) {
    return this.change(socket, data, false);
  }

  @SubscribeMessage('chat:delete')
  remove(@ConnectedSocket() socket: Socket, @MessageBody() data: unknown) {
    return this.change(socket, data, true);
  }

  private change(socket: Socket, data: unknown, remove: boolean) {
    return this.act(socket, async (account) => {
      const saved = await this.chat.changeMessage(account, data, remove);
      this.server.to(saved.members.map(channel)).emit('chat:changed', { roomId: saved.message.roomId, message: saved.message });
      return saved.message;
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
