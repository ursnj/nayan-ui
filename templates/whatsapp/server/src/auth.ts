import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';
import { Database } from './database';
import { handlePattern, record, tokenPattern } from './validation';

export interface Account {
  id: string;
  name: string;
  bio: string;
}

const work = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
export const sessionDuration = 12 * 60 * 60 * 1000;
export const sessionCookie = 'relay_session';
const dummySalt = randomBytes(16);
const dummyHash = scryptSync('', dummySalt, 64, work);
const digest = (token: string) => createHash('sha256').update(token).digest('hex');

export function cookieToken(header?: string) {
  return header?.match(/(?:^|;\s*)relay_session=([A-Za-z0-9_-]{43})(?:;|$)/)?.[1];
}

export function httpToken(authorization?: string, cookie?: string) {
  return /^Bearer ([A-Za-z0-9_-]{43})$/.exec(authorization ?? '')?.[1] ?? cookieToken(cookie);
}

function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, work, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

function credentials(payload: unknown) {
  const { username, password, name } = record(payload);
  const id = typeof username === 'string' ? username.trim().toLowerCase() : '';
  if (!handlePattern.test(id) || typeof password !== 'string' || password.length < 12 || password.length > 128) {
    throw new BadRequestException('Use a valid username and a password of 12 to 128 characters.');
  }
  return { id, password, name: typeof name === 'string' ? name.trim() : '' };
}

@Injectable()
export class Auth {
  constructor(private readonly db: Database) {}

  async register(payload: unknown) {
    const { id, password, name } = credentials(payload);
    if (!name || name.length > 60 || name.includes('\0')) throw new BadRequestException('Enter a display name of up to 60 characters.');
    const salt = randomBytes(16);
    const hash = await derive(password, salt);
    const { rowCount } = await this.db.pool.query('INSERT INTO accounts (id, name, password_hash) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [
      id,
      name,
      salt.toString('hex') + ':' + hash.toString('hex')
    ]);
    if (!rowCount) throw new ConflictException('That username is unavailable.');
    return this.open({ id, name, bio: '' });
  }

  async login(payload: unknown) {
    const { id, password } = credentials(payload);
    const {
      rows: [account]
    } = await this.db.pool.query<Account & { password_hash: string }>('SELECT id, name, bio, password_hash FROM accounts WHERE id = $1', [id]);
    const stored = account?.password_hash.split(':');
    const salt = stored ? Buffer.from(stored[0], 'hex') : dummySalt;
    const hash = stored ? Buffer.from(stored[1], 'hex') : dummyHash;
    const candidate = await derive(password, salt);
    if (!timingSafeEqual(hash, candidate) || !account) throw new UnauthorizedException('Invalid username or password.');
    return this.open({ id: account.id, name: account.name, bio: account.bio });
  }

  private async open(user: Account) {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + sessionDuration);
    await this.db.transaction(async (db) => {
      await db.query('DELETE FROM sessions WHERE account_id = $1 AND expires_at <= now()', [user.id]);
      await db.query('INSERT INTO sessions VALUES ($1, $2, $3)', [digest(token), user.id, expiresAt]);
    });
    return { user, token };
  }

  async authenticate(token: unknown) {
    if (typeof token !== 'string' || !tokenPattern.test(token)) return undefined;
    const key = digest(token);
    const {
      rows: [session]
    } = await this.db.pool.query<{ id: string; expires_at: Date }>(
      'SELECT account_id AS id, expires_at FROM sessions WHERE token_hash = $1 AND expires_at > now()',
      [key]
    );
    return session && { id: session.id, key, expiresAt: session.expires_at.getTime() };
  }

  async profile(id: string) {
    const {
      rows: [user]
    } = await this.db.pool.query<Account>('SELECT id, name, bio FROM accounts WHERE id = $1', [id]);
    return user;
  }

  async revoke(token: string) {
    if (!tokenPattern.test(token)) return undefined;
    const key = digest(token);
    const { rowCount } = await this.db.pool.query('DELETE FROM sessions WHERE token_hash = $1', [key]);
    return rowCount ? key : undefined;
  }
}
