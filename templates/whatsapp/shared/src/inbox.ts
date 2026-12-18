import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { roomDisplay, type Account, type ChatMessage, type Room } from './models';

export type Connection = 'connecting' | 'online' | 'offline';
export interface Credentials {
  username: string;
  password: string;
  name: string;
}
export interface Thread {
  room: Room;
  display: ReturnType<typeof roomDisplay>;
  last: Room['last'];
  unread: number;
}

interface Session {
  user: Account;
  token?: string;
}
interface History {
  roomId: string;
  messages: ChatMessage[];
  hasMore: boolean;
}
interface Page {
  messages: ChatMessage[];
  hasMore: boolean;
}
type Reply<T> = { ok: true; data: T } | { ok: false; error: string };

async function request<T>(socket: Socket | null, name: string, data: unknown): Promise<T> {
  if (!socket?.connected) throw new Error('Reconnect to the server and try again.');
  const result: Reply<T> = await socket.timeout(5500).emitWithAck(name, data);
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

async function http(endpoint: string, path: string, method: string, token?: string, body?: unknown) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    return await fetch(endpoint + path, {
      method,
      credentials: 'include',
      signal: controller.signal,
      headers: { ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
  } finally {
    clearTimeout(timer);
  }
}

function merge(previous: ChatMessage[], incoming: ChatMessage[]) {
  const messages = new Map(previous.map((item) => [item.id, item]));
  for (const item of incoming) {
    const existing = messages.get(item.id);
    if (!existing || (!existing.deleted && (item.deleted || (item.editedAt ?? 0) >= (existing.editedAt ?? 0)))) messages.set(item.id, item);
  }
  return [...messages.values()].sort((a, b) => a.sequence - b.sequence);
}

export function useInbox(endpoint: string, conversationVisible: boolean, native = false) {
  const [session, setSession] = useState<Session>();
  const [booting, setBooting] = useState(true);
  const [roomId, setRoomId] = useState('');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [history, setHistory] = useState<History>();
  const [historyBusy, setHistoryBusy] = useState(false);
  const [connection, setConnection] = useState<Connection>('connecting');
  const [problem, setProblem] = useState('');
  const [activity, setActivity] = useState<{ roomId: string; account: string }>();
  const [revision, updateRevision] = useState(0);
  const [socialRevision, invalidateSocial] = useState(0);
  const socketRef = useRef<Socket | null>(null);
  const refreshRooms = useRef<() => void>(() => {});
  const typingAt = useRef({ roomId: '', time: 0 });
  const sendAttempt = useRef<{ key: string; id: string } | undefined>(undefined);
  const account = session?.user.id ?? '';
  const token = session?.token;

  const report = useCallback((error: unknown) => {
    setProblem(error instanceof Error ? error.message : String(error));
  }, []);

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        if (native) return;
        const response = await http(endpoint, '/auth/session', 'GET');
        if (response.status === 401) {
          return;
        }
        if (!response.ok) throw new Error('Could not restore your session.');
        const { user } = (await response.json()) as Session;
        if (active) setSession({ user });
      } catch (error) {
        if (active) report(error);
      } finally {
        if (active) setBooting(false);
      }
    }
    void restore();
    return () => {
      active = false;
    };
  }, [endpoint, native, report]);

  async function authenticate(credentials: Credentials, register: boolean) {
    setProblem('');
    try {
      const response = await http(endpoint, register ? '/auth/register' : '/auth/login', 'POST', undefined, {
        ...credentials,
        session: native ? 'token' : 'cookie'
      });
      const result = await response.json();
      if (!response.ok) throw new Error(typeof result.message === 'string' ? result.message : 'Sign-in failed.');
      setSession(result as Session);
      return true;
    } catch (error) {
      report(error);
      return false;
    }
  }

  const reset = useCallback(() => {
    setSession(undefined);
    setRooms([]);
    setHistory(undefined);
    setRoomId('');
    setActivity(undefined);
    sendAttempt.current = undefined;
  }, []);

  async function signOut() {
    try {
      const response = await http(endpoint, '/auth/logout', 'POST', token);
      if (!response.ok && response.status !== 401) throw new Error('Could not sign out.');
      reset();
      setProblem('');
      return true;
    } catch (error) {
      report(error);
      return false;
    }
  }

  useEffect(() => {
    if (!account) return;
    let mounted = true;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    let typingTimeout: ReturnType<typeof setTimeout> | undefined;
    let fetching = false;
    let refreshAgain = false;
    const socket = io(endpoint, {
      transports: ['websocket'],
      auth: token ? { token } : {},
      withCredentials: !native,
      autoConnect: false,
      timeout: 5500
    });
    socketRef.current = socket;
    setConnection('connecting');

    async function loadRooms() {
      if (!mounted || !socket.connected) return;
      if (fetching) {
        refreshAgain = true;
        return;
      }
      fetching = true;
      try {
        const list = await request<Room[]>(socket, 'chat:list', {});
        if (mounted) setRooms(list);
      } catch (error) {
        if (mounted && socket.connected) report(error);
      } finally {
        fetching = false;
        if (refreshAgain) {
          refreshAgain = false;
          schedule();
        }
      }
    }

    function schedule() {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => void loadRooms(), 70);
    }

    async function expired() {
      if (!mounted) return;
      reset();
      setProblem('Your session ended. Sign in again.');
    }

    refreshRooms.current = schedule;
    socket.on('connect', () => {
      setConnection('online');
      setProblem('');
      void loadRooms();
      updateRevision((value) => value + 1);
      invalidateSocial((value) => value + 1);
    });
    socket.on('disconnect', (reason) => {
      if (reason === 'io server disconnect') void expired();
      else setConnection('offline');
    });
    socket.on('connect_error', (error) => {
      if (error.message === 'UNAUTHORIZED') void expired();
      else setConnection('offline');
    });
    socket.on('chat:changed', (event?: { message?: ChatMessage }) => {
      const incoming = event?.message;
      if (incoming) {
        setHistory((previous) => (previous?.roomId === incoming.roomId ? { ...previous, messages: merge(previous.messages, [incoming]) } : previous));
      }
      schedule();
    });
    for (const event of ['social:changed', 'social:activity', 'social:communities-changed']) {
      socket.on(event, () => invalidateSocial((value) => value + 1));
    }
    socket.on('chat:presence', (event: { account: string; online: boolean }) => {
      setRooms((previous) =>
        previous.map((room) => ({
          ...room,
          members: room.members.map((member) => (member.id === event.account ? { ...member, online: event.online } : member))
        }))
      );
    });
    socket.on('account:changed', (user: Account) => {
      if (user.id === account) setSession((previous) => (previous ? { ...previous, user } : previous));
      schedule();
    });
    socket.on('chat:typing', (event: { roomId: string; account: string }) => {
      setActivity(event);
      clearTimeout(typingTimeout);
      typingTimeout = setTimeout(() => setActivity(undefined), 2500);
    });
    socket.connect();
    return () => {
      mounted = false;
      clearTimeout(typingTimeout);
      clearTimeout(refreshTimer);
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      refreshRooms.current = () => {};
    };
  }, [account, endpoint, native, report, reset, token]);

  const threads: Thread[] = rooms.map((room) => ({ room, display: roomDisplay(room, account), last: room.last, unread: room.unread }));
  const conversation = roomId ? threads.find((thread) => thread.room.id === roomId) : undefined;
  const messages = history?.roomId === roomId ? history.messages : [];

  useEffect(() => {
    if (!roomId || !socketRef.current?.connected) return;
    let active = true;
    setHistoryBusy(true);
    // Install the room before fetching so messages arriving during the fetch can be merged.
    setHistory((previous) => (previous?.roomId === roomId ? previous : { roomId, messages: [], hasMore: false }));
    request<Page>(socketRef.current, 'chat:history', { roomId })
      .then((page) => {
        if (!active) return;
        setHistory((previous) => {
          const first = page.messages[0]?.sequence ?? 0;
          return {
            roomId,
            hasMore: page.hasMore,
            messages: merge(previous?.roomId === roomId ? previous.messages.filter((item) => item.sequence >= first) : [], page.messages)
          };
        });
      })
      .catch((error) => {
        if (active && socketRef.current?.connected) report(error);
      })
      .finally(() => {
        if (active) setHistoryBusy(false);
      });
    return () => {
      active = false;
    };
  }, [roomId, revision, report]);

  const lastSequence = messages.at(-1)?.sequence ?? 0;
  const readSequence = conversation?.room.members.find((member) => member.id === account)?.readSequence ?? 0;
  useEffect(() => {
    if (!conversationVisible || !roomId || connection !== 'online' || !lastSequence || lastSequence <= readSequence) return;
    const timer = setTimeout(() => {
      void request(socketRef.current, 'chat:read', { roomId, sequence: lastSequence }).catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [connection, conversationVisible, lastSequence, readSequence, roomId]);

  async function older() {
    const before = messages[0]?.sequence;
    if (!before || historyBusy) return;
    setHistoryBusy(true);
    try {
      const page = await request<Page>(socketRef.current, 'chat:history', { roomId, before });
      setHistory((previous) =>
        previous?.roomId === roomId
          ? {
              ...previous,
              hasMore: page.hasMore,
              messages: merge(previous.messages, page.messages)
            }
          : previous
      );
    } catch (error) {
      report(error);
    } finally {
      setHistoryBusy(false);
    }
  }

  const findPeople = useCallback((query: string) => request<Account[]>(socketRef.current, 'chat:directory', { query }), []);
  async function createConversation(members: string[], name: string) {
    setProblem('');
    try {
      const result = await request<{ roomId: string }>(socketRef.current, 'chat:create', { members, name });
      setRoomId(result.roomId);
      refreshRooms.current();
      return true;
    } catch (error) {
      report(error);
      return false;
    }
  }

  async function updateProfile(name: string, bio: string) {
    setProblem('');
    try {
      const user = await request<Account>(socketRef.current, 'account:update', { name, bio });
      setSession((previous) => (previous ? { ...previous, user } : previous));
      return true;
    } catch (error) {
      report(error);
      return false;
    }
  }

  function typing() {
    const time = Date.now();
    if (!roomId || !socketRef.current?.connected || (typingAt.current.roomId === roomId && time - typingAt.current.time < 1400)) return;
    typingAt.current = { roomId, time };
    void request(socketRef.current, 'chat:typing', { roomId }).catch(() => {});
  }

  async function write(event: 'chat:send' | 'chat:edit' | 'chat:delete', data: Record<string, unknown>) {
    setProblem('');
    try {
      const result = await request<ChatMessage>(socketRef.current, event, { ...data, roomId });
      setHistory((previous) => (previous?.roomId === roomId ? { ...previous, messages: merge(previous.messages, [result]) } : previous));
      return true;
    } catch (error) {
      report(error);
      return false;
    }
  }

  async function send(text: string, replyTo?: string) {
    const body = text.trim();
    if (!body || !roomId || !account) return false;
    const key = JSON.stringify([roomId, body, replyTo]);
    if (sendAttempt.current?.key !== key) {
      sendAttempt.current = { key, id: account + ':' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) };
    }
    const ok = await write('chat:send', { id: sendAttempt.current.id, body, replyTo });
    if (ok) sendAttempt.current = undefined;
    return ok;
  }

  const socialRequest = useCallback(<T>(name: string, data: unknown = {}) => request<T>(socketRef.current, name, data), []);
  async function upload(base64: string) {
    const response = await http(endpoint, '/images', 'POST', token, { base64: base64.replace(/^data:image\/[^;]+;base64,/, '') });
    const result = await response.json();
    if (!response.ok) throw new Error(typeof result.message === 'string' ? result.message : 'The photo could not be uploaded.');
    return result.image as string;
  }

  return {
    upload,
    socialRequest,
    socialRevision,
    account,
    user: session?.user,
    booting,
    threads,
    conversation,
    messages,
    connection,
    problem,
    clearProblem: () => setProblem(''),
    activity,
    historyBusy,
    hasMore: history?.roomId === roomId && history.hasMore,
    selectRoom: setRoomId,
    older,
    authenticate,
    signOut,
    createConversation,
    findPeople,
    updateProfile,
    typing,
    send,
    editMessage: (id: string, body: string) => write('chat:edit', { id, body }),
    deleteMessage: (id: string) => write('chat:delete', { id })
  };
}

export function useDirectory(active: boolean, connection: Connection, find: (query: string) => Promise<Account[]>) {
  const [query, setQuery] = useState('');
  const [people, setPeople] = useState<Account[]>([]);
  const [selected, setSelected] = useState<Account[]>([]);
  const [groupName, setGroupName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!active || connection !== 'online') return;
    let mounted = true;
    setLoading(true);
    const timer = setTimeout(() => {
      find(query)
        .then((result) => {
          if (mounted) {
            setPeople(result);
            setError('');
          }
        })
        .catch((error) => {
          if (mounted) setError(error.message);
        })
        .finally(() => {
          if (mounted) setLoading(false);
        });
    }, 130);
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [active, connection, find, query]);

  return {
    query,
    setQuery,
    people,
    selected,
    groupName,
    setGroupName,
    loading,
    error,
    toggle: (person: Account) =>
      setSelected((previous) =>
        previous.some((item) => item.id === person.id)
          ? previous.filter((item) => item.id !== person.id)
          : previous.length < 15
            ? [...previous, person]
            : previous
      ),
    reset: () => {
      setQuery('');
      setSelected([]);
      setGroupName('');
    }
  };
}
