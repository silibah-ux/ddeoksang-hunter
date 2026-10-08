import type { Video } from "@/types";

const DAY_MS = 86400000;

/** Videos under this length are treated as Shorts (matches the card badge). */
export const SHORTS_MAX_SECONDS = 60;

export function isShortVideo(durationSeconds: number): boolean {
  return durationSeconds < SHORTS_MAX_SECONDS;
}

/** Age in days; never below 0 so clock skew can't produce negative values. */
export function getAgeDays(publishedAt: string, now: number = Date.now()): number {
  const t = new Date(publishedAt).getTime();
  if (!Number.isFinite(t)) return 0;
  return Math.max(0, (now - t) / DAY_MS);
}

/**
 * Views per day since upload. Age is floored at 1 day so a video published a
 * few hours ago isn't scored as if all its views came in a fraction of a day.
 */
export function calculateViewsPerDay(
  viewCount: number,
  publishedAt: string,
  now: number = Date.now()
): number {
  return viewCount / Math.max(1, getAgeDays(publishedAt, now));
}

/** Views divided by channel subscribers (1.0 = as many views as subscribers). */
export function calculateSubscriberRatio(viewCount: number, subscriberCount: number): number {
  if (subscriberCount <= 0) return 0;
  return viewCount / subscriberCount;
}

export function getViewsPerDay(video: Video, now: number = Date.now()): number {
  return video.viewsPerDay ?? calculateViewsPerDay(video.viewCount, video.publishedAt, now);
}

export function getSubscriberRatio(video: Video): number {
  return video.subscriberRatio ?? calculateSubscriberRatio(video.viewCount, video.channel.subscriberCount);
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}
