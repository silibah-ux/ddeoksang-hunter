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
