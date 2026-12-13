import { AsyncLocalStorage } from "node:async_hooks";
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

/**
 * A collection job's quota allowance. Calls made inside `withQuotaMeter` are
 * counted here and refused once they would go over `limit`.
 */
export class BudgetExceededError extends QuotaExceededError {
  constructor(message = "Collection job reached its quota budget") {
    super(message);
    this.name = "BudgetExceededError";
  }
}

export interface QuotaMeter {
  limit: number;
  used: number;
}

const meterStorage = new AsyncLocalStorage<QuotaMeter>();

/** Run `fn` with every YouTube call inside it counted against `meter`. */
export function withQuotaMeter<T>(meter: QuotaMeter, fn: () => Promise<T>): Promise<T> {
  return meterStorage.run(meter, fn);
}

/** Units left in the current job's budget (Infinity outside a job). */
export function meterRemaining(): number {
  const meter = meterStorage.getStore();
  return meter ? Math.max(0, meter.limit - meter.used) : Infinity;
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

/** 응답이 멈춘 요청 하나가 작업 전체(함수 최대 300초)를 잡아먹지 않게 끊는 시간 */
export const REQUEST_TIMEOUT_MS = 20_000;

/** YouTube는 실패한 요청(잘못된 요청 등)에도 최소 1유닛을 매긴다. */
const FAILED_REQUEST_COST = 1;

export async function youtubeGet<T>(
  endpoint: string,
  params: Record<string, string>
): Promise<T> {
  const cost = quotaCost(endpoint);
  const meter = meterStorage.getStore();
  if (meter && meter.used + cost > meter.limit) {
    throw new BudgetExceededError(
      `Job budget ${meter.limit} reached (${meter.used} used, ${endpoint} costs ${cost})`
    );
  }
  // 확인 직후 바로 예약해야 동시 호출(기준선 5개 병렬 등)이 함께 확인을 통과해 예산을 넘지 않는다.
  // 끝나면 실제로 매겨진 만큼(charged)으로 맞춘다.
  if (meter) meter.used += cost;
  let charged = 0;
  try {
    const keys = await getUsableKeys(cost);
    if (keys.length === 0) {
      throw new QuotaExceededError("All YouTube API keys are quota-exhausted for today");
    }

    for (const key of keys) {
      const searchParams = new URLSearchParams({ ...params, key: key.value });
      charged = cost; // 보낸 뒤 시간 초과·네트워크 오류가 나도 과금됐을 수 있다
      const response = await fetch(`${YOUTUBE_API_BASE}/${endpoint}?${searchParams}`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (response.ok) {
        await trackQuotaUsage(cost, key.id);
        return await response.json();
      }

      const errorBody = await response.text();
      if (response.status === 403 && isQuotaErrorBody(errorBody)) {
        // This key is out of quota — remember that and try the next key.
        await markQuotaExhausted(key.id);
        charged = 0;
        continue;
      }

      charged = FAILED_REQUEST_COST;
      await trackQuotaUsage(FAILED_REQUEST_COST, key.id);
      throw new YouTubeAPIError(
        response.status,
        `YouTube API error (${response.status}, ${key.id} key): ${errorBody}`
      );
    }

    // 모든 키가 쿼터 초과로 거절했다: 이 작업 예산에서는 쓴 것이 없다
    throw new QuotaExceededError("All YouTube API keys are quota-exhausted for today");
  } finally {
    if (meter) meter.used += charged - cost;
  }
}
