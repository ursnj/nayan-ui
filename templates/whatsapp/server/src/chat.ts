import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Database } from './database';
import { chatIdPattern, handlePattern, record } from './validation';

interface MessageRow {
  sequence: string;
  id: string;
  roomId: string;
  sender: string;
  body: string;
  sentAt: Date;
}

const columns = 'sequence, id, room_id AS "roomId", sender, body, sent_at AS "sentAt"';
const message = ({ sequence, sentAt, ...row }: MessageRow) => ({ ...row, sentAt: sentAt.getTime() });

export class ChatError extends Error {}

@Injectable()
export class Chat {
  constructor(private readonly db: Database) {}

  async sync(account: string, payload: unknown) {
    const { after } = record(payload);
    if (typeof after !== 'number' || !Number.isSafeInteger(after) || after < 0) throw new ChatError('Invalid sync cursor.');
    const { rows: rooms } = await this.db.pool.query(
      `
      SELECT r.id, r.name, json_agg(json_build_object('id', a.id, 'name', a.name) ORDER BY a.id) AS members
      FROM rooms r
      JOIN room_members m ON m.room_id = r.id
      JOIN accounts a ON a.id = m.account_id
      WHERE EXISTS (SELECT 1 FROM room_members mine WHERE mine.room_id = r.id AND mine.account_id = $1)
      GROUP BY r.id ORDER BY r.id
    `,
      [account]
    );
    const { rows: messages } = await this.db.pool.query<MessageRow>(
      `
      SELECT ${columns} FROM messages
      WHERE sequence > $2 AND EXISTS (
        SELECT 1 FROM room_members WHERE room_id = messages.room_id AND account_id = $1
      )
      ORDER BY sequence LIMIT 100
    `,
      [account, after]
    );
    return {
      rooms,
      messages: messages.map(message),
      cursor: Number(messages.at(-1)?.sequence ?? after),
      hasMore: messages.length === 100
    };
  }

  async create(account: string, payload: unknown) {
    const { name, members } = record(payload);
    if (
      !Array.isArray(members) ||
      members.length < 1 ||
      members.length > 15 ||
      !members.every((id) => typeof id === 'string' && handlePattern.test(id))
    )
      throw new ChatError('Enter 1 to 15 valid usernames.');
    const ids = [...new Set<string>([account, ...members])].sort();
    const title = typeof name === 'string' ? name.trim() : '';
    if (ids.length < 2 || title.length > 60 || (ids.length > 2 && !title)) throw new ChatError('Enter other members and a group name if needed.');
    const roomId = title ? randomUUID() : 'direct:' + ids.join(':');
    await this.db.transaction(async (db) => {
      const { rowCount } = await db.query('SELECT id FROM accounts WHERE id = ANY($1::text[])', [ids]);
      if (rowCount !== ids.length) throw new ChatError('One or more usernames could not be added.');
      await db.query('INSERT INTO rooms (id, name) VALUES ($1, $2) ON CONFLICT DO NOTHING', [roomId, title || null]);
      await db.query('INSERT INTO room_members SELECT $1, unnest($2::text[]) ON CONFLICT DO NOTHING', [roomId, ids]);
    });
    return { roomId, members: ids };
  }

  async members(account: string, roomId: unknown) {
    if (typeof roomId !== 'string' || !chatIdPattern.test(roomId)) throw new ChatError('Invalid conversation.');
    const { rows } = await this.db.pool.query<{ account_id: string }>(
      `
      SELECT account_id FROM room_members WHERE room_id = $1 AND EXISTS (
        SELECT 1 FROM room_members WHERE room_id = $1 AND account_id = $2
      )
    `,
      [roomId, account]
    );
    if (!rows.length) throw new ChatError('Conversation access denied.');
    return rows.map((row) => row.account_id);
  }

  async send(account: string, payload: unknown) {
    const { id, roomId, body } = record(payload);
    if (
      typeof id !== 'string' ||
      !chatIdPattern.test(id) ||
      !id.startsWith(account + ':') ||
      typeof roomId !== 'string' ||
      !chatIdPattern.test(roomId) ||
      typeof body !== 'string' ||
      !body.trim() ||
      body.length > 2000 ||
      body.includes('\0')
    )
      throw new ChatError('Invalid message.');
    const members = await this.members(account, roomId);
    const saved = await this.db.transaction(async (db) => {
      // Serialize allocation of sync cursors so clients never skip a late commit.
      await db.query('SELECT pg_advisory_xact_lock(808905)');
      const {
        rows: [inserted]
      } = await db.query<MessageRow>(
        `
        INSERT INTO messages (id, room_id, sender, body) VALUES ($1, $2, $3, $4)
        ON CONFLICT DO NOTHING RETURNING ${columns}
      `,
        [id, roomId, account, body.trim()]
      );
      if (inserted) return inserted;
      const {
        rows: [existing]
      } = await db.query<MessageRow>('SELECT ' + columns + ' FROM messages WHERE id = $1 AND sender = $2', [id, account]);
      if (!existing || existing.roomId !== roomId || existing.body !== body.trim()) throw new ChatError('Message ID already in use.');
      return existing;
    });
    return { message: message(saved), members };
  }
}
