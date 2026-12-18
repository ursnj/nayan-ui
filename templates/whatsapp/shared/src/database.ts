import { sqlite, type SQLiteDatabase, type SQLiteStatement } from 'nayan-ui/sqlite';
import type { ChatMessage, Room, StoredMessage } from './models';

export interface Snapshot {
  rooms: Room[];
  messages: StoredMessage[];
  readAt: Map<string, number>;
}

let opening: Promise<SQLiteDatabase> | undefined;

export function database() {
  opening ??= sqlite
    .open('relay-chat-server')
    .then(async (db) => {
      try {
        await db.batch([
          {
            sql: 'CREATE TABLE IF NOT EXISTS messages (account TEXT NOT NULL, id TEXT NOT NULL, room TEXT NOT NULL, sender TEXT NOT NULL, body TEXT NOT NULL, sent_at INTEGER NOT NULL, pending INTEGER NOT NULL, PRIMARY KEY (account, id))'
          },
          { sql: 'CREATE INDEX IF NOT EXISTS messages_by_room ON messages (account, room, sent_at, id)' },
          { sql: 'CREATE TABLE IF NOT EXISTS rooms (account TEXT NOT NULL, id TEXT NOT NULL, details TEXT NOT NULL, PRIMARY KEY (account, id))' },
          { sql: 'CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)' },
          {
            sql: 'CREATE TABLE IF NOT EXISTS seen (account TEXT NOT NULL, room TEXT NOT NULL, seen_at INTEGER NOT NULL, PRIMARY KEY (account, room))'
          }
        ]);
        return db;
      } catch (error) {
        await db.close();
        throw error;
      }
    })
    .catch((error) => {
      opening = undefined;
      throw error;
    });
  return opening;
}

const insert = 'INSERT OR IGNORE INTO messages (account, id, room, sender, body, sent_at, pending) VALUES (?, ?, ?, ?, ?, ?, ?)';

function messageParams(account: string, message: ChatMessage, pending: boolean) {
  return [account, message.id, message.roomId, message.sender, message.body, message.sentAt, Number(pending)];
}

function setting(key: string, value: string): SQLiteStatement {
  return { sql: 'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', params: [key, value] };
}

export async function snapshot(account: string): Promise<Snapshot> {
  const db = await database();
  const result = await db.query('SELECT id, room, sender, body, sent_at, pending FROM messages WHERE account = ? ORDER BY sent_at, id', [account]);
  const reads = await db.query('SELECT room, seen_at FROM seen WHERE account = ?', [account]);
  const rooms = await db.query('SELECT details FROM rooms WHERE account = ?', [account]);
  const messages = result.rows.map(([id, roomId, sender, body, sentAt, pending]) => ({
    id: String(id),
    roomId: String(roomId),
    sender: sender as string,
    body: String(body),
    sentAt: Number(sentAt),
    pending: Number(pending) === 1,
    failed: Number(pending) === -1
  }));
  return {
    rooms: rooms.rows.map(([details]) => JSON.parse(String(details)) as Room),
    messages,
    readAt: new Map(reads.rows.map(([room, seenAt]) => [String(room), Number(seenAt)]))
  };
}

export async function queueMessage(account: string, message: ChatMessage) {
  const db = await database();
  await db.run(insert, messageParams(account, message, true));
}

export async function pendingMessages(account: string): Promise<ChatMessage[]> {
  const db = await database();
  const { rows } = await db.query('SELECT id, room, sender, body, sent_at FROM messages WHERE account = ? AND pending = 1 ORDER BY sent_at, id', [
    account
  ]);
  return rows.map(([id, roomId, sender, body, sentAt]) => ({
    id: String(id),
    roomId: String(roomId),
    sender: sender as string,
    body: String(body),
    sentAt: Number(sentAt)
  }));
}

export async function applySync(account: string, messages: readonly ChatMessage[], catalog?: { rooms: readonly Room[]; cursor: number }) {
  const db = await database();
  await db.batch([
    ...messages.map((message) => ({
      sql: 'INSERT INTO messages (account, id, room, sender, body, sent_at, pending) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (account, id) DO UPDATE SET sent_at = excluded.sent_at, pending = 0',
      params: messageParams(account, message, false)
    })),
    ...(catalog
      ? [
          { sql: 'DELETE FROM rooms WHERE account = ?', params: [account] },
          ...catalog.rooms.map((room) => ({
            sql: 'INSERT INTO rooms (account, id, details) VALUES (?, ?, ?)',
            params: [account, room.id, JSON.stringify(room)]
          })),
          setting('cursor:' + account, String(catalog.cursor))
        ]
      : [])
  ]);
}

export async function syncCursor(account: string) {
  const db = await database();
  const row = await db.get('SELECT value FROM settings WHERE key = ?', ['cursor:' + account]);
  return Number(row?.[0] ?? 0);
}

export async function markRead(account: string, roomId: string, through: number) {
  const db = await database();
  await db.run(
    'INSERT INTO seen (account, room, seen_at) VALUES (?, ?, ?) ON CONFLICT (account, room) DO UPDATE SET seen_at = MAX(seen_at, excluded.seen_at)',
    [account, roomId, through]
  );
}

export async function rejectMessage(account: string, id: string) {
  const db = await database();
  await db.run('UPDATE messages SET pending = -1 WHERE account = ? AND id = ? AND pending = 1', [account, id]);
}
