import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { applySync, markRead, pendingMessages, queueMessage, rejectMessage, snapshot, syncCursor, type Snapshot } from './database';
import { roomDisplay, type Account, type ChatMessage, type Room, type StoredMessage } from './models';

export type Connection = 'connecting' | 'online' | 'offline';
export interface Credentials {
  username: string;
  password: string;
  name: string;
}
export interface Thread {
  room: Room;
  display: ReturnType<typeof roomDisplay>;
  last: StoredMessage | undefined;
  unread: number;
}

interface Session {
  user: Account;
  token: string;
}
interface Sync {
  rooms: Room[];
  messages: ChatMessage[];
  cursor: number;
  hasMore: boolean;
}
type Reply<T> = { ok: true; data: T } | { ok: false; code: string; error: string };
const empty: Snapshot = { rooms: [], messages: [], readAt: new Map() };

class ServerError extends Error {
  constructor(
    readonly code: string,
    message: string
  ) {
    super(message);
  }
}

async function request<T>(socket: Socket, event: string, payload: unknown) {
  if (!socket.connected) throw new ServerError('OFFLINE', 'The server is offline.');
  const reply: Reply<T> = await socket.timeout(5500).emitWithAck(event, payload);
  if (!reply.ok) throw new ServerError(reply.code, reply.error);
  return reply.data;
}

export function useInbox(endpoint: string, conversationVisible: boolean) {
  const [session, setSession] = useState<Session>();
  const [roomId, setRoomId] = useState('');
  const [view, setView] = useState<{ scope: string; data: Snapshot }>();
  const [connection, setConnection] = useState<Connection>('connecting');
  const [problem, setProblem] = useState('');
  const [activity, setActivity] = useState<{ roomId: string; account: string }>();
  const socketRef = useRef<Socket | null>(null);
  const refreshRef = useRef<() => void>(() => {});
  const typingAt = useRef(0);
  const account = session?.user.id ?? '';
  const scope = endpoint + '/' + account;

  function report(error: unknown) {
    setProblem(error instanceof Error ? error.message : String(error));
  }

  async function authenticate(credentials: Credentials, register: boolean) {
    setProblem('');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(endpoint + (register ? '/auth/register' : '/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
        signal: controller.signal
      });
      const result = await response.json();
      if (!response.ok) throw new Error(typeof result.message === 'string' ? result.message : 'Sign-in failed.');
      setRoomId('');
      setSession(result as Session);
      return true;
    } catch (error) {
      report(error);
      return false;
    } finally {
      clearTimeout(timeout);
    }
  }

  function signOut() {
    if (!session) return;
    setSession(undefined);
    setView(undefined);
    setProblem('');
    setActivity(undefined);
    void fetch(endpoint + '/auth/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + session.token } }).catch(() => {});
  }

  useEffect(() => {
    if (!session) return;
    let mounted = true;
    let running = false;
    let repeat = false;
    let typingTimeout: ReturnType<typeof setTimeout> | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const socket = io(endpoint, { transports: ['websocket'], auth: { token: session.token }, autoConnect: false, timeout: 5500 });
    socketRef.current = socket;
    setConnection('connecting');

    async function load() {
      const data = await snapshot(scope);
      if (mounted) setView({ scope, data });
    }

    function unauthorized() {
      setSession(undefined);
      setView(undefined);
      setActivity(undefined);
      setProblem('Your session ended. Sign in again.');
    }

    async function sync() {
      if (!mounted || !socket.connected) return;
      if (running) {
        repeat = true;
        return;
      }
      clearTimeout(retry);
      running = true;
      try {
        for (const item of await pendingMessages(scope)) {
          if (!mounted) return;
          try {
            const saved = await request<ChatMessage>(socket, 'chat:send', { id: item.id, roomId: item.roomId, body: item.body });
            await applySync(scope, [saved]);
          } catch (error) {
            if (!(error instanceof ServerError) || error.code !== 'REJECTED') throw error;
            await rejectMessage(scope, item.id);
            if (mounted) report(error);
          }
        }
        let hasMore = true;
        while (mounted && hasMore) {
          const after = await syncCursor(scope);
          const next = await request<Sync>(socket, 'chat:sync', { after });
          await applySync(scope, next.messages, next);
          hasMore = next.hasMore;
        }
        if (mounted) setConnection('online');
      } catch (error) {
        if (mounted && error instanceof ServerError && error.code === 'UNAUTHORIZED') unauthorized();
        else if (mounted) {
          setConnection('offline');
          retry = setTimeout(() => void sync(), 2500);
        }
      } finally {
        running = false;
        if (mounted) void load().catch(report);
        if (repeat) {
          repeat = false;
          void sync();
        }
      }
    }

    refreshRef.current = () => void sync();
    socket.on('connect', refreshRef.current);
    socket.on('chat:changed', refreshRef.current);
    socket.on('disconnect', (reason) => {
      if (reason === 'io server disconnect') unauthorized();
      else setConnection('offline');
    });
    socket.on('connect_error', (error) => {
      if (error.message === 'UNAUTHORIZED') unauthorized();
      else setConnection('offline');
    });
    socket.on('chat:typing', (event: { roomId: string; account: string }) => {
      setActivity(event);
      clearTimeout(typingTimeout);
      typingTimeout = setTimeout(() => setActivity(undefined), 2500);
    });

    load()
      .then(() => {
        if (mounted) socket.connect();
      })
      .catch(report);
    return () => {
      mounted = false;
      clearTimeout(typingTimeout);
      clearTimeout(retry);
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      refreshRef.current = () => {};
    };
  }, [endpoint, scope, session]);

  const data = view?.scope === scope ? view.data : empty;
  const threads: Thread[] = data.rooms
    .map((room) => {
      const history = data.messages.filter((message) => message.roomId === room.id);
      return {
        room,
        display: roomDisplay(room, account),
        last: history.at(-1),
        unread: history.filter((message) => message.sender !== account && message.sentAt > (data.readAt.get(room.id) ?? 0)).length
      };
    })
    .sort((a, b) => (b.last?.sentAt ?? 0) - (a.last?.sentAt ?? 0));
  const conversation = threads.find((thread) => thread.room.id === roomId) ?? threads[0];
  const messages = data.messages.filter((message) => message.roomId === conversation?.room.id);
  const visibleRoom = conversationVisible ? conversation?.room.id : undefined;
  const incoming = messages.reduce((latest, message) => (message.sender === account ? latest : message.sentAt), 0);
  const readThrough = visibleRoom ? (data.readAt.get(visibleRoom) ?? 0) : 0;

  useEffect(() => {
    if (!visibleRoom || incoming <= readThrough) return;
    let mounted = true;
    markRead(scope, visibleRoom, incoming)
      .then(() => {
        if (!mounted) return;
        setView((previous) => {
          if (previous?.scope !== scope) return previous;
          const readAt = new Map(previous.data.readAt);
          readAt.set(visibleRoom, Math.max(readAt.get(visibleRoom) ?? 0, incoming));
          return { scope, data: { ...previous.data, readAt } };
        });
      })
      .catch(report);
    return () => {
      mounted = false;
    };
  }, [scope, incoming, readThrough, visibleRoom]);

  async function createConversation(usernames: string, name: string) {
    const socket = socketRef.current;
    if (!socket) return false;
    try {
      setProblem('');
      const members = usernames
        .toLowerCase()
        .split(/[,\s]+/)
        .filter(Boolean);
      const result = await request<{ roomId: string }>(socket, 'chat:create', { members, name });
      setRoomId(result.roomId);
      refreshRef.current();
      return true;
    } catch (error) {
      report(error);
      return false;
    }
  }

  function typing() {
    const socket = socketRef.current;
    const clock = Date.now();
    if (!conversation || !socket?.connected || clock - typingAt.current < 1200) return;
    typingAt.current = clock;
    void request(socket, 'chat:typing', { roomId: conversation.room.id }).catch(() => {});
  }

  async function send(text: string) {
    const body = text.trim();
    if (!body || body.length > 2000 || !conversation || !session) return false;
    const sentAt = Date.now();
    const id = account + ':' + sentAt.toString(36) + '-' + Math.random().toString(36).slice(2);
    try {
      const target = conversation.room.id;
      setRoomId(target);
      await queueMessage(scope, { id, roomId: target, sender: account, body, sentAt });
      const next = await snapshot(scope);
      setView((current) => (current?.scope === scope ? { scope, data: next } : current));
      refreshRef.current();
      return true;
    } catch (error) {
      report(error);
      return false;
    }
  }

  return {
    account,
    user: session?.user,
    threads,
    conversation,
    messages,
    connection,
    problem,
    activity,
    ready: view?.scope === scope,
    selectRoom: setRoomId,
    authenticate,
    signOut,
    createConversation,
    typing,
    send
  };
}
