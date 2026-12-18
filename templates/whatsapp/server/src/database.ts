import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Pool, type PoolClient } from 'pg';

@Injectable()
export class Database implements OnModuleInit, OnModuleDestroy {
  readonly pool: Pool;

  constructor() {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
    this.pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10, statement_timeout: 5000, connectionTimeoutMillis: 5000 });
  }

  async onModuleInit() {
    await this.transaction(async (db) => {
      await db.query('SELECT pg_advisory_xact_lock(808904)');
      await db.query(`
        CREATE TABLE IF NOT EXISTS accounts (
          id TEXT PRIMARY KEY, name TEXT NOT NULL, password_hash TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sessions (
          token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts (id),
          expires_at TIMESTAMPTZ NOT NULL
        );
        CREATE INDEX IF NOT EXISTS sessions_by_account ON sessions (account_id, expires_at);
        CREATE TABLE IF NOT EXISTS rooms (id TEXT PRIMARY KEY, name TEXT);
        CREATE TABLE IF NOT EXISTS room_members (
          room_id TEXT NOT NULL REFERENCES rooms (id), account_id TEXT NOT NULL REFERENCES accounts (id),
          PRIMARY KEY (room_id, account_id)
        );
        CREATE INDEX IF NOT EXISTS rooms_by_member ON room_members (account_id, room_id);
        CREATE TABLE IF NOT EXISTS messages (
          sequence BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE, id TEXT PRIMARY KEY,
          room_id TEXT NOT NULL, sender TEXT NOT NULL, body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
          sent_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
          FOREIGN KEY (room_id, sender) REFERENCES room_members (room_id, account_id)
        );
        CREATE INDEX IF NOT EXISTS messages_by_room ON messages (room_id, sequence);
        ALTER TABLE accounts ADD COLUMN IF NOT EXISTS bio TEXT NOT NULL DEFAULT '';
        ALTER TABLE room_members ADD COLUMN IF NOT EXISTS read_sequence BIGINT NOT NULL DEFAULT 0;
        ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to TEXT REFERENCES messages (id);
        ALTER TABLE messages ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ;
        ALTER TABLE messages ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
        CREATE TABLE IF NOT EXISTS communities (
          id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL,
          owner TEXT NOT NULL REFERENCES accounts(id), image TEXT
        );
        CREATE TABLE IF NOT EXISTS community_members (
          community_id TEXT NOT NULL REFERENCES communities(id), account_id TEXT NOT NULL REFERENCES accounts(id),
          PRIMARY KEY (community_id, account_id)
        );
        CREATE TABLE IF NOT EXISTS uploaded_images (
          file_name TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES accounts(id),
          created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
        );
        CREATE TABLE IF NOT EXISTS posts (
          id TEXT PRIMARY KEY, author TEXT NOT NULL REFERENCES accounts(id), body TEXT NOT NULL, image TEXT,
          community_id TEXT REFERENCES communities(id), created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
          CHECK (char_length(body) <= 1200 AND (char_length(body) > 0 OR image IS NOT NULL))
        );
        CREATE INDEX IF NOT EXISTS posts_timeline ON posts (created_at DESC, id);
        CREATE TABLE IF NOT EXISTS post_likes (
          post_id TEXT NOT NULL REFERENCES posts(id), account_id TEXT NOT NULL REFERENCES accounts(id),
          PRIMARY KEY (post_id, account_id)
        );
        CREATE TABLE IF NOT EXISTS comments (
          id TEXT PRIMARY KEY, post_id TEXT NOT NULL REFERENCES posts(id), author TEXT NOT NULL REFERENCES accounts(id),
          body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 800), created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
        );
        CREATE INDEX IF NOT EXISTS comments_by_post ON comments (post_id, created_at);
        CREATE TABLE IF NOT EXISTS social_notifications (
          id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, recipient TEXT NOT NULL REFERENCES accounts(id),
          actor TEXT NOT NULL REFERENCES accounts(id), kind TEXT NOT NULL, target TEXT NOT NULL, detail TEXT NOT NULL,
          event_key TEXT NOT NULL DEFAULT '', seen BOOLEAN NOT NULL DEFAULT false,
          created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
          UNIQUE(recipient,actor,kind,target,event_key)
        );
        CREATE INDEX IF NOT EXISTS notifications_by_recipient ON social_notifications (recipient,id DESC);
      `);
      if (process.env.CHAT_SEED_DEMO === 'true' && process.env.NODE_ENV !== 'production' && (process.env.CHAT_HOST ?? '127.0.0.1') === '127.0.0.1') {
        await db.query('CREATE TABLE IF NOT EXISTS seed_history (id TEXT PRIMARY KEY)');
        const { rowCount } = await db.query("INSERT INTO seed_history VALUES ('local-demo-v1') ON CONFLICT DO NOTHING");
        if (rowCount) {
          await db.query('SELECT pg_advisory_xact_lock(808905)');
          await db.query(await readFile(join(__dirname, '..', 'seed', 'demo.sql'), 'utf8'));
        }
        const social = await db.query("INSERT INTO seed_history VALUES ('local-social-v1') ON CONFLICT DO NOTHING");
        if (social.rowCount) await db.query(await readFile(join(__dirname, '..', 'seed', 'social.sql'), 'utf8'));
      }
    });
  }

  async transaction<T>(work: (client: PoolClient) => Promise<T>) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async onModuleDestroy() {
    await this.pool.end();
  }
}
