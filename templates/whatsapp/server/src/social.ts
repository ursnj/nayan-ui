import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { ChatError } from './chat';
import { Database } from './database';
import { record } from './validation';

export const imageDirectory = join(__dirname, '..', 'public', 'images');
const namePattern = /^upload-[a-f0-9-]{36}\.jpg$/;
const idPattern = /^[a-z0-9-]{1,70}$/;
const selectPost = `
  SELECT p.id, p.body, p.image, floor(extract(epoch FROM p.created_at)*1000)::float8 AS "createdAt",
    a.id AS "authorId", a.name AS "authorName", c.id AS "communityId", c.name AS "communityName",
    (SELECT count(*)::int FROM post_likes l WHERE l.post_id=p.id) AS likes,
    (SELECT count(*)::int FROM comments n WHERE n.post_id=p.id) AS comments,
    EXISTS (SELECT 1 FROM post_likes l WHERE l.post_id=p.id AND l.account_id=$1) AS liked
  FROM posts p JOIN accounts a ON a.id=p.author LEFT JOIN communities c ON c.id=p.community_id
`;

function identifier(value: unknown): string {
  if (typeof value !== 'string' || !idPattern.test(value)) throw new ChatError('Invalid item.');
  return value;
}

function content(value: unknown, limit: number) {
  if (typeof value !== 'string' || value.length > limit || value.includes('\0')) throw new ChatError('Invalid text.');
  return value.trim();
}

@Injectable()
export class Social {
  constructor(private readonly db: Database) {}

  async snapshot(account: string, value: unknown) {
    const query = record(value);
    const community = query.community == null ? null : identifier(query.community);
    const mine = query.mine === true ? account : null;
    const before = typeof query.before === 'number' && Number.isFinite(query.before) ? query.before : null;
    const { rows } = await this.db.pool.query(
      selectPost +
        `
      WHERE ($2::text IS NULL OR p.community_id=$2) AND ($3::text IS NULL OR p.author=$3)
        AND ($4::double precision IS NULL OR floor(extract(epoch FROM p.created_at)*1000)<$4)
      ORDER BY p.created_at DESC,p.id LIMIT 31
    `,
      [account, community, mine, before]
    );
    return { posts: rows.slice(0, 30), hasMore: rows.length > 30 };
  }

  async communities(account: string) {
    const { rows } = await this.db.pool.query(
      `
      SELECT c.id,c.name,c.description,c.image,
        (SELECT count(*)::int FROM community_members m WHERE m.community_id=c.id) AS members,
        EXISTS (SELECT 1 FROM community_members m WHERE m.community_id=c.id AND m.account_id=$1) AS joined
      FROM communities c ORDER BY c.name
    `,
      [account]
    );
    return rows;
  }

  async createCommunity(account: string, value: unknown) {
    const data = record(value);
    const name = content(data.name, 50);
    const description = content(data.description, 220);
    if (!name || !description) throw new ChatError('Enter a community name and description.');
    const id = randomUUID();
    await this.db.transaction(async (db) => {
      await db.query('INSERT INTO communities (id,name,description,owner) VALUES ($1,$2,$3,$4)', [id, name, description, account]);
      await db.query('INSERT INTO community_members VALUES ($1,$2)', [id, account]);
    });
    return { id };
  }

  async join(account: string, value: unknown) {
    const data = record(value);
    const id = identifier(data.id);
    if (typeof data.join !== 'boolean') throw new ChatError('Invalid membership request.');
    if (data.join) {
      const result = await this.db.pool.query('INSERT INTO community_members SELECT id,$2 FROM communities WHERE id=$1 ON CONFLICT DO NOTHING', [
        id,
        account
      ]);
      if (!result.rowCount && !(await this.db.pool.query('SELECT 1 FROM communities WHERE id=$1', [id])).rowCount)
        throw new ChatError('Community not found.');
    } else {
      await this.db.pool.query('DELETE FROM community_members WHERE community_id=$1 AND account_id=$2', [id, account]);
    }
    return data.join;
  }

  async upload(account: string, value: unknown) {
    const { base64 } = record(value);
    if (typeof base64 !== 'string' || base64.length > 5_600_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
      throw new BadRequestException('Choose a JPEG, PNG, or WebP image under 4 MB.');
    }
    const original = Buffer.from(base64, 'base64');
    if (original.length > 4_194_304) throw new BadRequestException('Choose an image under 4 MB.');
    const jpeg = original[0] === 255 && original[1] === 216 && original[2] === 255;
    const png = original.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const webp = original.toString('ascii', 0, 4) === 'RIFF' && original.toString('ascii', 8, 12) === 'WEBP';
    if (!jpeg && !png && !webp) throw new BadRequestException('Unsupported image format.');
    let cleaned: Buffer;
    try {
      cleaned = await sharp(original, { limitInputPixels: 24_000_000 })
        .rotate()
        .resize(1440, 1440, {
          fit: 'inside',
          withoutEnlargement: true
        })
        .jpeg({ quality: 83 })
        .toBuffer();
    } catch {
      throw new BadRequestException('The image could not be read. Try a smaller image.');
    }
    const image = 'upload-' + randomUUID() + '.jpg';
    await mkdir(imageDirectory, { recursive: true });
    const path = join(imageDirectory, image);
    await writeFile(path, cleaned, { flag: 'wx', mode: 0o644 });
    try {
      await this.db.pool.query('INSERT INTO uploaded_images (file_name,owner) VALUES ($1,$2)', [image, account]);
    } catch (error) {
      await unlink(path).catch(() => {});
      throw error;
    }
    return { image };
  }

  async post(account: string, value: unknown) {
    const data = record(value);
    const id = identifier(data.id);
    const body = content(data.body, 1200);
    const image = data.image ?? null;
    const community = data.community == null ? null : identifier(data.community);
    if ((!body && !image) || (image !== null && (typeof image !== 'string' || !namePattern.test(image))))
      throw new ChatError('Add text or a photo to your post.');
    await this.db.transaction(async (db) => {
      if (community && !(await db.query('SELECT 1 FROM community_members WHERE community_id=$1 AND account_id=$2', [community, account])).rowCount) {
        throw new ChatError('Join this community before posting.');
      }
      if (image && !(await db.query('SELECT 1 FROM uploaded_images WHERE file_name=$1 AND owner=$2', [image, account])).rowCount) {
        throw new ChatError('Upload this photo before posting.');
      }
      const inserted = await db.query('INSERT INTO posts (id,author,body,image,community_id) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING', [
        id,
        account,
        body,
        image,
        community
      ]);
      if (
        !inserted.rowCount &&
        !(
          await db.query(
            'SELECT 1 FROM posts WHERE id=$1 AND author=$2 AND body=$3 AND image IS NOT DISTINCT FROM $4 AND community_id IS NOT DISTINCT FROM $5',
            [id, account, body, image, community]
          )
        ).rowCount
      )
        throw new ChatError('Post ID already in use.');
    });
    return { id };
  }

  async like(account: string, value: unknown) {
    const data = record(value);
    const id = identifier(data.id);
    if (typeof data.like !== 'boolean') throw new ChatError('Invalid reaction.');
    return this.db.transaction(async (db) => {
      const {
        rows: [post]
      } = await db.query<{ author: string }>('SELECT author FROM posts WHERE id=$1', [id]);
      if (!post) throw new ChatError('Post not found.');
      if (data.like) {
        const inserted = await db.query('INSERT INTO post_likes VALUES ($1,$2) ON CONFLICT DO NOTHING', [id, account]);
        if (inserted.rowCount && post.author !== account)
          await db.query("INSERT INTO social_notifications (recipient,actor,kind,target,detail) VALUES ($1,$2,'like',$3,'') ON CONFLICT DO NOTHING", [
            post.author,
            account,
            id
          ]);
      } else await db.query('DELETE FROM post_likes WHERE post_id=$1 AND account_id=$2', [id, account]);
      return post.author;
    });
  }

  async comments(value: unknown) {
    const id = identifier(record(value).id);
    const { rows } = await this.db.pool.query(
      `
      SELECT n.id,n.body,a.name AS "authorName",a.id AS "authorId", floor(extract(epoch FROM n.created_at)*1000)::float8 AS "createdAt"
      FROM comments n JOIN accounts a ON a.id=n.author WHERE n.post_id=$1 ORDER BY n.created_at,n.id LIMIT 100
    `,
      [id]
    );
    return rows;
  }

  async comment(account: string, value: unknown) {
    const data = record(value);
    const id = identifier(data.id);
    const body = content(data.body, 800);
    if (!body) throw new ChatError('Write a comment first.');
    return this.db.transaction(async (db) => {
      const {
        rows: [post]
      } = await db.query<{ author: string }>('SELECT author FROM posts WHERE id=$1', [id]);
      if (!post) throw new ChatError('Post not found.');
      const comment = randomUUID();
      await db.query('INSERT INTO comments (id,post_id,author,body) VALUES ($1,$2,$3,$4)', [comment, id, account, body]);
      if (post.author !== account)
        await db.query("INSERT INTO social_notifications (recipient,actor,kind,target,detail,event_key) VALUES ($1,$2,'comment',$3,$4,$5)", [
          post.author,
          account,
          id,
          body.slice(0, 120),
          comment
        ]);
      return post.author;
    });
  }

  async activity(account: string) {
    const { rows } = await this.db.pool.query(
      `
      SELECT n.id::text,n.kind,n.target,n.detail,n.seen,a.name AS "actorName",a.id AS "actorId",
        floor(extract(epoch FROM n.created_at)*1000)::float8 AS "createdAt"
      FROM social_notifications n JOIN accounts a ON a.id=n.actor WHERE n.recipient=$1 ORDER BY n.id DESC LIMIT 80
    `,
      [account]
    );
    return rows;
  }

  async markSeen(account: string) {
    await this.db.pool.query('UPDATE social_notifications SET seen=true WHERE recipient=$1 AND seen=false', [account]);
  }

  async recordChat(account: string, members: string[], message: { id: string; roomId: string; body: string }) {
    await this.db.pool.query(
      `
      INSERT INTO social_notifications (recipient,actor,kind,target,detail,event_key)
      SELECT member,$1,'chat',$2,$3,$4 FROM unnest($5::text[]) member WHERE member<>$1
      ON CONFLICT DO NOTHING
    `,
      [account, message.roomId, message.body.slice(0, 120), message.id, members]
    );
  }
}
