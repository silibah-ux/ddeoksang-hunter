import { Redis } from "@upstash/redis";

let redis: Redis | null = null;

function getRedis(): Redis | null {
  if (redis) return redis;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  redis = new Redis({ url, token });
  return redis;
}

/**
 * Generic cache wrapper.
 * Returns cached data if available, otherwise calls fetcher and caches result.
 * Gracefully degrades if Redis is not configured.
 */
export async function withCache<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const r = getRedis();

  if (r) {
    try {
      const cached = await r.get<T>(key);
      if (cached !== null && cached !== undefined) {
        return cached;
      }
    } catch {
      // Redis error — fall through to fetcher
    }
  }

  const data = await fetcher();

  if (r) {
    try {
      await r.set(key, JSON.stringify(data), { ex: ttlSeconds });
    } catch {
      // Redis write error — non-fatal
    }
  }

  return data;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

/**
 * Fixed-window rate limiter keyed by an arbitrary identifier (e.g. client IP).
 * Fails open: if Redis is not configured or errors, requests are allowed so a
 * cache outage never takes the search API down.
 */
export async function checkRateLimit(
  scope: string,
  identifier: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const r = getRedis();
  if (!r) return { allowed: true, retryAfterSeconds: 0 };

  const nowSec = Math.floor(Date.now() / 1000);
  const windowIndex = Math.floor(nowSec / windowSeconds);
  const key = `rl:${scope}:${identifier}:${windowIndex}`;

  try {
    const [count] = await r
      .pipeline()
      .incr(key)
      .expire(key, windowSeconds)
      .exec<[number, number]>();

    if (count > limit) {
      const windowEnd = (windowIndex + 1) * windowSeconds;
      return { allowed: false, retryAfterSeconds: Math.max(1, windowEnd - nowSec) };
    }
  } catch {
    // Redis error — fail open
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

/** Track YouTube API quota usage */
export async function trackQuotaUsage(units: number): Promise<void> {
  const r = getRedis();
  if (!r) return;

  const today = new Date().toISOString().split("T")[0];
  const key = `quota:${today}`;

  try {
    await r.incrby(key, units);
    await r.expire(key, 90000); // 25 hours
  } catch {
    // non-fatal
  }
}

export async function getRemainingQuota(): Promise<number> {
  const r = getRedis();
  if (!r) return 10000;

  const today = new Date().toISOString().split("T")[0];
  const key = `quota:${today}`;

  try {
    const used = await r.get<number>(key);
    return 10000 - (used ?? 0);
  } catch {
    return 10000;
  }
}
