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

// --- YouTube API quota tracking -------------------------------------------
// Each API key (a separate Google Cloud project) has its own 10,000-unit daily
// quota, so usage is counted per key. The quota resets at midnight Pacific
// time, so the counter's date is the Pacific date, not the UTC date.

export const DAILY_QUOTA_LIMIT = 10000;

export type QuotaKeyId = "primary" | "backup";

const pacificDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function quotaKey(keyId: QuotaKeyId): string {
  return `quota:${keyId}:${pacificDateFormat.format(new Date())}`;
}

/** Units used today by this key (0 if Redis is not configured or errors). */
export async function getQuotaUsed(keyId: QuotaKeyId): Promise<number> {
  const r = getRedis();
  if (!r) return 0;
  try {
    return (await r.get<number>(quotaKey(keyId))) ?? 0;
  } catch {
    return 0;
  }
}

/** Track YouTube API quota usage for one key (atomic INCRBY). */
export async function trackQuotaUsage(
  units: number,
  keyId: QuotaKeyId = "primary"
): Promise<void> {
  const r = getRedis();
  if (!r) return;

  const key = quotaKey(keyId);
  try {
    await r.incrby(key, units);
    await r.expire(key, 90000); // 25 hours
  } catch {
    // non-fatal
  }
}

/**
 * Record that Google reported this key's quota as exhausted, so later calls
 * skip it instead of re-discovering the 403 (also corrects drift between our
 * local count and the real quota).
 */
export async function markQuotaExhausted(keyId: QuotaKeyId): Promise<void> {
  const r = getRedis();
  if (!r) return;
  try {
    await r.set(quotaKey(keyId), DAILY_QUOTA_LIMIT, { ex: 90000 });
  } catch {
    // non-fatal
  }
}

/** Remaining units across all configured keys. */
export async function getRemainingQuota(): Promise<number> {
  const keyIds: QuotaKeyId[] = ["primary"];
  if (process.env.YOUTUBE_API_KEY_BACKUP) keyIds.push("backup");

  const used = await Promise.all(keyIds.map(getQuotaUsed));
  return used.reduce((sum, u) => sum + Math.max(0, DAILY_QUOTA_LIMIT - u), 0);
}

// --- Simple flags ------------------------------------------------------------

/** Whether a flag set with setFlag is still alive (false if Redis is not configured). */
export async function hasFlag(key: string): Promise<boolean> {
  const r = getRedis();
  if (!r) return false;
  try {
    return (await r.exists(key)) === 1;
  } catch {
    return false;
  }
}

/** Set a flag that expires after ttlSeconds (no-op if Redis is not configured). */
export async function setFlag(key: string, ttlSeconds: number): Promise<void> {
  const r = getRedis();
  if (!r) return;
  try {
    await r.set(key, 1, { ex: ttlSeconds });
  } catch {
    // non-fatal
  }
}
