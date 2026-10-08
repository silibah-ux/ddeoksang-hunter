/**
 * Filtering and sorting shared by the discover page, the curated page and the
 * curated API. Pure functions only (no React, no DB) so they run in the
 * browser and on the server and can be tested directly.
 */
import type {
  Video,
  SortOption,
  PeriodOption,
  DurationOption,
  RegionOption,
} from "@/types";
import { MIN_SUBSCRIBER_COUNT, MIN_VIEW_COUNT } from "@/lib/constants";
import { getViewsPerDay, getSubscriberRatio } from "@/lib/metrics";

// Subscriber step values (actual numbers) for the min/max sliders
export const SUB_STEPS = [0, 1000, 5000, 10000, 50000, 100000, 1000000, Infinity];

/** Detailed numeric filters. 0 (or "") means "no limit" for every field. */
export interface AdvancedFilters {
  minViews: number;
  maxViews: number;
  minLikes: number;
  minComments: number;
  minEngagement: number; // percent
  minVelocity: number; // views per day
  minSubRatio: number; // views / subscribers
  minDurationMin: number;
  maxDurationMin: number;
  dateFrom: string; // YYYY-MM-DD, interpreted as UTC
  dateTo: string; // YYYY-MM-DD, interpreted as UTC (inclusive)
}

export const DEFAULT_ADVANCED: AdvancedFilters = {
  minViews: 0,
  maxViews: 0,
  minLikes: 0,
  minComments: 0,
  minEngagement: 0,
  minVelocity: 0,
  minSubRatio: 0,
  minDurationMin: 0,
  maxDurationMin: 0,
  dateFrom: "",
  dateTo: "",
};

export interface FilterState {
  q: string;
  category: string;
  sort: SortOption;
  minScore: number;
  minSubs: number; // subscriber step index
  maxSubs: number; // subscriber step index
  period: PeriodOption;
  duration: DurationOption;
  region: RegionOption;
  advanced: AdvancedFilters;
}

export const initialFilters: FilterState = {
  q: "",
  category: "all",
  sort: "outlier",
  minScore: 0,
  minSubs: 1, // index 1 = 1K
  maxSubs: 7, // index 7 = 전체 (상한 없음)
  period: "all",
  duration: "no-shorts",
  region: "KR",
  advanced: DEFAULT_ADVANCED,
};

export function countActiveAdvanced(a: AdvancedFilters): number {
  return (Object.keys(DEFAULT_ADVANCED) as (keyof AdvancedFilters)[]).filter(
    (k) => a[k] !== DEFAULT_ADVANCED[k]
  ).length;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Start of the given UTC day, or NaN if the string is not a real date. */
function utcDayStart(date: string): number {
  if (!DATE_PATTERN.test(date)) return NaN;
  const t = Date.parse(`${date}T00:00:00.000Z`);
  // Date.parse normalises e.g. 2026-02-31 → Mar 3; reject by round-tripping.
  return Number.isFinite(t) && new Date(t).toISOString().startsWith(date) ? t : NaN;
}

export function dateRangeToTimestamps(a: Pick<AdvancedFilters, "dateFrom" | "dateTo">): {
  from: number | null;
  to: number | null;
} {
  const from = utcDayStart(a.dateFrom);
  const toStart = utcDayStart(a.dateTo);
  return {
    from: Number.isNaN(from) ? null : from,
    to: Number.isNaN(toStart) ? null : toStart + 86400000 - 1,
  };
}

export function matchesAdvanced(
  v: Video,
  a: AdvancedFilters,
  now: number = Date.now()
): boolean {
  if (v.viewCount < a.minViews) return false;
  if (a.maxViews > 0 && v.viewCount > a.maxViews) return false;
  if (v.likeCount < a.minLikes) return false;
  if (v.commentCount < a.minComments) return false;
  if (v.engagementRate < a.minEngagement) return false;
  if (a.minVelocity > 0 && getViewsPerDay(v, now) < a.minVelocity) return false;
  if (a.minSubRatio > 0 && getSubscriberRatio(v) < a.minSubRatio) return false;

  if (v.durationSeconds < a.minDurationMin * 60) return false;
  if (a.maxDurationMin > 0 && v.durationSeconds > a.maxDurationMin * 60) return false;

  const { from, to } = dateRangeToTimestamps(a);
  if (from !== null || to !== null) {
    const published = new Date(v.publishedAt).getTime();
    if (from !== null && published < from) return false;
    if (to !== null && published > to) return false;
  }
  return true;
}

export function sortVideos(videos: Video[], sort: SortOption, now: number = Date.now()): Video[] {
  const result = [...videos];
  switch (sort) {
    case "outlier":
      result.sort((a, b) => b.outlierScore - a.outlierScore);
      break;
    case "views":
      result.sort((a, b) => b.viewCount - a.viewCount);
      break;
    case "engagement":
      result.sort((a, b) => b.engagementRate - a.engagementRate);
      break;
    case "recent":
      result.sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
      break;
    case "velocity":
      result.sort((a, b) => getViewsPerDay(b, now) - getViewsPerDay(a, now));
      break;
    case "subRatio":
      result.sort((a, b) => getSubscriberRatio(b) - getSubscriberRatio(a));
      break;
  }
  return result;
}

const PERIOD_DAYS: Record<string, number> = { "7d": 7, "30d": 30, "90d": 90, "365d": 365 };

export function matchesDuration(seconds: number, duration: DurationOption): boolean {
  switch (duration) {
    case "no-shorts": return seconds >= 60;
    case "shorts": return seconds < 60;
    case "short": return seconds >= 60 && seconds < 480;
    case "medium": return seconds >= 480 && seconds < 1200;
    case "long": return seconds >= 1200;
    default: return true;
  }
}

/** Apply every filter in the UI, then sort. */
export function applyClientFilters(
  videos: Video[],
  filters: FilterState,
  now: number = Date.now()
): Video[] {
  const minSubVal = SUB_STEPS[filters.minSubs] ?? 0;
  const maxSubVal = SUB_STEPS[filters.maxSubs] ?? Infinity;
  const periodDays = PERIOD_DAYS[filters.period];
  const periodCutoff = periodDays ? now - periodDays * 86400000 : null;

  const result = videos.filter((v) => {
    // Noise removal: exclude meaningless channels/videos and suspected ads
    if (v.channel.subscriberCount < MIN_SUBSCRIBER_COUNT || v.viewCount < MIN_VIEW_COUNT) return false;
    if (v.isSuspectedAd) return false;

    if (periodCutoff !== null && new Date(v.publishedAt).getTime() < periodCutoff) return false;
    if (filters.minScore > 0 && v.outlierScore < filters.minScore) return false;

    const subs = v.channel.subscriberCount;
    if (subs < minSubVal || (maxSubVal !== Infinity && subs >= maxSubVal)) return false;

    if (filters.duration !== "any" && !matchesDuration(v.durationSeconds, filters.duration)) return false;

    return matchesAdvanced(v, filters.advanced, now);
  });

  return sortVideos(result, filters.sort, now);
}

// --- Query-string (de)serialisation for the curated API -------------------

const ADVANCED_PARAM: Record<keyof AdvancedFilters, string> = {
  minViews: "minViews",
  maxViews: "maxViews",
  minLikes: "minLikes",
  minComments: "minComments",
  minEngagement: "minEngagement",
  minVelocity: "minVelocity",
  minSubRatio: "minSubRatio",
  minDurationMin: "minDurationMin",
  maxDurationMin: "maxDurationMin",
  dateFrom: "dateFrom",
  dateTo: "dateTo",
};

/** Upper bounds that keep values safely inside Number / BigInt / Postgres ranges. */
const NUMERIC_MAX: Record<Exclude<keyof AdvancedFilters, "dateFrom" | "dateTo">, number> = {
  minViews: 1e12,
  maxViews: 1e12,
  minLikes: 1e12,
  minComments: 1e12,
  minEngagement: 100,
  minVelocity: 1e10,
  minSubRatio: 1e7,
  minDurationMin: 1440,
  maxDurationMin: 1440,
};

export function appendAdvancedParams(sp: URLSearchParams, a: AdvancedFilters): void {
  (Object.keys(ADVANCED_PARAM) as (keyof AdvancedFilters)[]).forEach((k) => {
    if (a[k] !== DEFAULT_ADVANCED[k]) sp.set(ADVANCED_PARAM[k], String(a[k]));
  });
}

/** Parse + validate. Returns an error message instead of silently ignoring bad input. */
export function parseAdvancedParams(
  sp: URLSearchParams
): { value: AdvancedFilters; error?: undefined } | { value?: undefined; error: string } {
  const out: AdvancedFilters = { ...DEFAULT_ADVANCED };

  for (const key of Object.keys(NUMERIC_MAX) as (keyof typeof NUMERIC_MAX)[]) {
    const raw = sp.get(ADVANCED_PARAM[key]);
    if (raw === null || raw === "") continue;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0 || n > NUMERIC_MAX[key]) {
      return { error: `잘못된 ${ADVANCED_PARAM[key]} 값입니다.` };
    }
    out[key] = n;
  }

  for (const key of ["dateFrom", "dateTo"] as const) {
    const raw = sp.get(ADVANCED_PARAM[key]);
    if (raw === null || raw === "") continue;
    if (Number.isNaN(utcDayStart(raw))) return { error: `잘못된 ${ADVANCED_PARAM[key]} 값입니다.` };
    out[key] = raw;
  }

  if (out.maxViews > 0 && out.maxViews < out.minViews) {
    return { error: "maxViews는 minViews보다 작을 수 없습니다." };
  }
  if (out.maxDurationMin > 0 && out.maxDurationMin < out.minDurationMin) {
    return { error: "maxDurationMin은 minDurationMin보다 작을 수 없습니다." };
  }
  const { from, to } = dateRangeToTimestamps(out);
  if (from !== null && to !== null && to < from) {
    return { error: "dateTo는 dateFrom보다 빠를 수 없습니다." };
  }
  return { value: out };
}
