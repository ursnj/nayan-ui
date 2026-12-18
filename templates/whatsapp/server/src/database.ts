import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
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
      `);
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
