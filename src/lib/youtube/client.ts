import {
  DAILY_QUOTA_LIMIT,
  getQuotaUsed,
  markQuotaExhausted,
  trackQuotaUsage,
  type QuotaKeyId,
} from "@/lib/redis";

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";

export class YouTubeAPIError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = "YouTubeAPIError";
  }
}

export class QuotaExceededError extends YouTubeAPIError {
  constructor(message = "YouTube Data API daily quota exhausted") {
    super(403, message);
    this.name = "QuotaExceededError";
  }
}

function isQuotaErrorBody(body: string): boolean {
  try {
    const parsed = JSON.parse(body);
    const reason = parsed?.error?.errors?.[0]?.reason;
    return reason === "quotaExceeded" || reason === "dailyLimitExceeded";
  } catch {
    return false;
  }
}

interface ApiKey {
  id: QuotaKeyId;
  value: string;
}

/** Quota units per call: search.list costs 100, videos/channels.list cost 1. */
function quotaCost(endpoint: string): number {
  return endpoint === "search" ? 100 : 1;
}

/**
 * Keys to try, in order: primary first, then backup. Keys whose tracked usage
 * has no room left for this call are skipped.
 */
async function getUsableKeys(cost: number): Promise<ApiKey[]> {
  const primary = process.env.YOUTUBE_API_KEY;
  if (!primary) {
    throw new YouTubeAPIError(500, "YouTube API key is not configured");
  }

  const keys: ApiKey[] = [{ id: "primary", value: primary }];
  const backup = process.env.YOUTUBE_API_KEY_BACKUP;
  if (backup) keys.push({ id: "backup", value: backup });

  const used = await Promise.all(keys.map((k) => getQuotaUsed(k.id)));
  return keys.filter((_, i) => used[i] + cost <= DAILY_QUOTA_LIMIT);
}

export async function youtubeGet<T>(
  endpoint: string,
  params: Record<string, string>
): Promise<T> {
  const cost = quotaCost(endpoint);
  const keys = await getUsableKeys(cost);

  if (keys.length === 0) {
    throw new QuotaExceededError("All YouTube API keys are quota-exhausted for today");
  }

  for (const key of keys) {
    const searchParams = new URLSearchParams({ ...params, key: key.value });
    const response = await fetch(`${YOUTUBE_API_BASE}/${endpoint}?${searchParams}`, {
      headers: { Accept: "application/json" },
    });

    if (response.ok) {
      await trackQuotaUsage(cost, key.id);
      return response.json();
    }

    const errorBody = await response.text();
    if (response.status === 403 && isQuotaErrorBody(errorBody)) {
      // This key is out of quota — remember that and try the next key.
      await markQuotaExhausted(key.id);
      continue;
    }

    throw new YouTubeAPIError(
      response.status,
      `YouTube API error (${response.status}, ${key.id} key): ${errorBody}`
    );
  }

  throw new QuotaExceededError("All YouTube API keys are quota-exhausted for today");
}
