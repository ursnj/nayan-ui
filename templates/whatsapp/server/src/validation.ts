export const handlePattern = /^[a-z][a-z0-9_]{2,31}$/;
export const chatIdPattern = /^[a-zA-Z0-9:_-]{1,100}$/;
export const tokenPattern = /^[A-Za-z0-9_-]{43}$/;

export function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export class RateLimit {
  private readonly hits = new Map<string, { count: number; resets: number }>();

  allow(key: string, max: number) {
    const now = Date.now();
    const previous = this.hits.get(key);
    if (previous && previous.resets > now) return ++previous.count <= max;
    if (this.hits.size >= 1024) {
      for (const [entry, limit] of this.hits) if (limit.resets <= now) this.hits.delete(entry);
      if (this.hits.size >= 1024) return false;
    }
    this.hits.set(key, { count: 1, resets: now + 60_000 });
    return true;
  }
}
