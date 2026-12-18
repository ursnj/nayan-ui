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
  editedAt: Date | null;
  deleted: boolean;
  replyTo: string | null;
  replyBody?: string | null;
  replySender?: string | null;
}

const fields = `m.sequence, m.id, m.room_id AS "roomId", m.sender, m.body, m.sent_at AS "sentAt",
  m.edited_at AS "editedAt", m.deleted_at IS NOT NULL AS deleted, m.reply_to AS "replyTo"`;
const withReply = fields + ', parent.body AS "replyBody", parent.sender AS "replySender"';
const base = ' FROM messages m LEFT JOIN messages parent ON parent.id = m.reply_to';

function message(row: MessageRow) {
  return {
    id: row.id,
    roomId: row.roomId,
    sender: row.sender,
    body: row.body,
    sequence: Number(row.sequence),
    sentAt: row.sentAt.getTime(),
    editedAt: row.editedAt?.getTime() ?? null,
    deleted: row.deleted,
    reply:
      row.replyTo && row.replyBody != null && row.replySender != null
        ? { id: row.replyTo, body: row.replyBody.slice(0, 140), sender: row.replySender }
        : null
  };
}

export class ChatError extends Error {}

function identifier(value: unknown): value is string {
  return typeof value === 'string' && chatIdPattern.test(value);
}

function cleanBody(body: unknown) {
  if (typeof body !== 'string' || !body.trim() || body.length > 2000 || body.includes('\0'))
    throw new ChatError('Enter a message of up to 2,000 characters.');
  return body.trim();
}

@Injectable()
export class Chat {
  constructor(private readonly db: Database) {}

  async list(account: string) {
    const { rows } = await this.db.pool.query(
      `
      SELECT r.id, r.name,
        (SELECT json_agg(json_build_object('id', a.id, 'name', a.name, 'bio', a.bio,
          'readSequence', m.read_sequence) ORDER BY a.id)
         FROM room_members m JOIN accounts a ON a.id=m.account_id WHERE m.room_id=r.id) AS members,
        (SELECT count(*)::int FROM messages m WHERE m.room_id=r.id AND m.sequence > mine.read_sequence
          AND m.sender <> $1 AND m.deleted_at IS NULL) AS unread,
        CASE WHEN latest.id IS NOT NULL THEN json_build_object('id', latest.id, 'sender', latest.sender, 'body', latest.body,
          'deleted', latest.deleted_at IS NOT NULL, 'sentAt', floor(extract(epoch from latest.sent_at)*1000)) END AS last
      FROM room_members mine JOIN rooms r ON r.id=mine.room_id
      LEFT JOIN LATERAL (SELECT id, sender, body, sent_at, deleted_at, sequence FROM messages m
        WHERE m.room_id=r.id ORDER BY sequence DESC LIMIT 1) latest ON true
      WHERE mine.account_id=$1 ORDER BY latest.sequence DESC NULLS LAST, r.id
    `,
      [account]
    );
    return rows;
  }

  async history(account: string, payload: unknown) {
    const { roomId, before } = record(payload);
    await this.members(account, roomId);
    if (before !== undefined && (typeof before !== 'number' || !Number.isSafeInteger(before) || before < 1))
      throw new ChatError('Invalid history cursor.');
    const { rows } = await this.db.pool.query<MessageRow>(
      'SELECT ' + withReply + base + ' WHERE m.room_id=$1 AND ($2::bigint IS NULL OR m.sequence<$2) ORDER BY m.sequence DESC LIMIT 41',
      [roomId, before ?? null]
    );
    const hasMore = rows.length > 40;
    return { messages: rows.slice(0, 40).reverse().map(message), hasMore };
  }

  async directory(account: string, payload: unknown) {
    const input = record(payload).query;
    const query = typeof input === 'string' ? input.trim().toLowerCase().slice(0, 60) : '';
    if (query.includes('\0')) return [];
    const { rows } = await this.db.pool.query(
      `
      SELECT id, name, bio FROM accounts WHERE id <> $1 AND
      ($2 = '' OR strpos(id, $2)>0 OR strpos(lower(name), $2)>0)
      ORDER BY (id=$2) DESC, lower(name), id LIMIT 30
    `,
      [account, query]
    );
    return rows;
  }

  async updateProfile(account: string, payload: unknown) {
    const { name, bio } = record(payload);
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      name.length > 60 ||
      name.includes('\0') ||
      typeof bio !== 'string' ||
      bio.length > 160 ||
      bio.includes('\0')
    )
      throw new ChatError('Use a name up to 60 characters and a bio up to 160.');
    const {
      rows: [user]
    } = await this.db.pool.query('UPDATE accounts SET name=$2, bio=$3 WHERE id=$1 RETURNING id, name, bio', [account, name.trim(), bio.trim()]);
    return user;
  }

  async peers(account: string) {
    const { rows } = await this.db.pool.query<{ account_id: string }>(
      `
      SELECT DISTINCT other.account_id FROM room_members mine
      JOIN room_members other USING (room_id) WHERE mine.account_id = $1 AND other.account_id <> $1
    `,
      [account]
    );
    return rows.map((row) => row.account_id);
  }

  async sync(account: string, payload: unknown) {
    const { after } = record(payload);
    if (typeof after !== 'number' || !Number.isSafeInteger(after) || after < 0) throw new ChatError('Invalid sync cursor.');
    const rooms = await this.list(account);
    const { rows: messages } = await this.db.pool.query<MessageRow>(
      'SELECT ' +
        withReply +
        base +
        ` WHERE m.sequence > $2 AND EXISTS (
        SELECT 1 FROM room_members WHERE room_id=m.room_id AND account_id=$1
      ) ORDER BY m.sequence LIMIT 100`,
      [account, after]
    );
    return { rooms, messages: messages.map(message), cursor: Number(messages.at(-1)?.sequence ?? after), hasMore: messages.length === 100 };
  }

  async create(account: string, payload: unknown) {
    const { name, members } = record(payload);
    if (
      !Array.isArray(members) ||
      members.length < 1 ||
      members.length > 15 ||
      !members.every((id) => typeof id === 'string' && handlePattern.test(id))
    )
      throw new ChatError('Choose 1 to 15 people.');
    const ids = [...new Set<string>([account, ...members])].sort();
    const title = typeof name === 'string' ? name.trim() : '';
    if (ids.length < 2 || title.length > 60 || title.includes('\0') || (ids.length > 2 && !title)) {
      throw new ChatError('Choose other members and give group chats a name.');
    }
    const roomId = title ? randomUUID() : 'direct:' + ids.join(':');
    await this.db.transaction(async (db) => {
      const { rowCount } = await db.query('SELECT id FROM accounts WHERE id=ANY($1::text[])', [ids]);
      if (rowCount !== ids.length) throw new ChatError('One or more people could not be added.');
      await db.query('INSERT INTO rooms (id,name) VALUES ($1,$2) ON CONFLICT DO NOTHING', [roomId, title || null]);
      await db.query('INSERT INTO room_members (room_id,account_id) SELECT $1,unnest($2::text[]) ON CONFLICT DO NOTHING', [roomId, ids]);
    });
    return { roomId, members: ids };
  }

  async members(account: string, roomId: unknown) {
    if (!identifier(roomId)) throw new ChatError('Invalid conversation.');
    const { rows } = await this.db.pool.query<{ account_id: string }>(
      `
      SELECT account_id FROM room_members WHERE room_id=$1 AND EXISTS (
        SELECT 1 FROM room_members WHERE room_id=$1 AND account_id=$2
      )
    `,
      [roomId, account]
    );
    if (!rows.length) throw new ChatError('Conversation access denied.');
    return rows.map((row) => row.account_id);
  }

  async read(account: string, payload: unknown) {
    const { roomId, sequence } = record(payload);
    const members = await this.members(account, roomId);
    if (typeof sequence !== 'number' || !Number.isSafeInteger(sequence) || sequence < 1) throw new ChatError('Invalid read position.');
    const updated = await this.db.pool.query(
      `
      UPDATE room_members SET read_sequence=$3 WHERE account_id=$1 AND room_id=$2 AND read_sequence<$3
      AND EXISTS (SELECT 1 FROM messages WHERE room_id=$2 AND sequence=$3)
    `,
      [account, roomId, sequence]
    );
    return { members, roomId, updated: !!updated.rowCount };
  }

  async send(account: string, payload: unknown) {
    const { id, roomId, body, replyTo } = record(payload);
    if (!identifier(id) || !id.startsWith(account + ':') || !identifier(roomId) || (replyTo != null && !identifier(replyTo))) {
      throw new ChatError('Invalid message.');
    }
    const text = cleanBody(body);
    const members = await this.members(account, roomId);
    const saved = await this.db.transaction(async (db) => {
      // Serialize sequence allocation and commits for legacy incremental sync.
      await db.query('SELECT pg_advisory_xact_lock(808905)');
      const {
        rows: [existing]
      } = await db.query<MessageRow>('SELECT ' + withReply + base + ' WHERE m.id=$1 AND m.sender=$2', [id, account]);
      if (existing) {
        if (existing.roomId !== roomId || existing.body !== text || existing.replyTo !== (replyTo ?? null))
          throw new ChatError('Message ID already in use.');
        return existing;
      }
      if (replyTo) {
        const { rowCount } = await db.query('SELECT id FROM messages WHERE id=$1 AND room_id=$2 AND deleted_at IS NULL', [replyTo, roomId]);
        if (!rowCount) throw new ChatError('The message you are replying to is unavailable.');
      }
      await db.query('INSERT INTO messages (id,room_id,sender,body,reply_to) VALUES ($1,$2,$3,$4,$5)', [id, roomId, account, text, replyTo ?? null]);
      const {
        rows: [inserted]
      } = await db.query<MessageRow>('SELECT ' + withReply + base + ' WHERE m.id=$1', [id]);
      return inserted;
    });
    return { message: message(saved), members };
  }

  async changeMessage(account: string, payload: unknown, remove: boolean) {
    const { id, roomId, body } = record(payload);
    if (!identifier(roomId) || !identifier(id)) throw new ChatError('Invalid message.');
    const members = await this.members(account, roomId);
    const text = remove ? 'Message deleted' : cleanBody(body);
    const saved = await this.db.transaction(async (db) => {
      const { rowCount } = await db.query(
        `
        UPDATE messages SET body=$4,
          deleted_at=CASE WHEN $5 THEN clock_timestamp() ELSE NULL END,
          edited_at=CASE WHEN $5 THEN NULL ELSE clock_timestamp() END
        WHERE id=$1 AND room_id=$2 AND sender=$3 AND deleted_at IS NULL
      `,
        [id, roomId, account, text, remove]
      );
      if (!rowCount) throw new ChatError('That message cannot be changed.');
      const {
        rows: [row]
      } = await db.query<MessageRow>('SELECT ' + withReply + base + ' WHERE m.id=$1', [id]);
      return row;
    });
    return { message: message(saved), members };
  }
}
