/**
 * Channel baselines: what a channel's videos normally get.
 *
 * The outlier score compares a video against the median views of the channel's
 * recent uploads instead of the whole-channel average, which a few huge hits
 * (or the video being scored) would otherwise inflate.
 *
 * Cost: 2 quota units per channel (playlistItems.list + videos.list, up to 50
 * uploads), cached per channel so repeat searches cost nothing.
 */
import { youtubeGet, QuotaExceededError } from "./client";
import type { YouTubePlaylistItemsResponse, YouTubeVideoStatsResponse } from "./types";
import { withCache } from "@/lib/redis";
import { median, isShortVideo, getAgeDays } from "@/lib/metrics";
import { parseDuration } from "@/lib/format";

export interface RecentUpload {
  id: string;
  views: number;
  durationSeconds: number;
  publishedAt: string;
}

/** Recent uploads fetched per channel (one playlistItems page). */
export const RECENT_UPLOADS_LIMIT = 50;
/** Quota units spent to build one channel baseline. */
export const BASELINE_QUOTA_PER_CHANNEL = 2;

const CACHE_TTL_SECONDS = 3 * 86400;
/** Uploads younger than this haven't collected their views yet and would drag the median down. */
export const MATURE_AGE_DAYS = 3;
/** Minimum samples to trust a same-format (Shorts vs long-form) median. */
export const MIN_FORMAT_SAMPLES = 5;
/** Minimum samples to trust any median at all. */
export const MIN_ANY_SAMPLES = 3;

export interface Baseline {
  views: number;
  sampleSize: number;
}

/** Fetch up to 50 recent uploads with view counts and durations (2 quota units). */
export async function fetchRecentUploads(uploadsPlaylistId: string): Promise<RecentUpload[]> {
  const playlist = await youtubeGet<YouTubePlaylistItemsResponse>("playlistItems", {
    part: "contentDetails",
    playlistId: uploadsPlaylistId,
    maxResults: String(RECENT_UPLOADS_LIMIT),
  });

  const published = new Map<string, string>();
  for (const item of playlist.items ?? []) {
    const id = item.contentDetails?.videoId;
    if (id) published.set(id, item.contentDetails?.videoPublishedAt ?? "");
  }
  if (published.size === 0) return [];

  const stats = await youtubeGet<YouTubeVideoStatsResponse>("videos", {
    part: "statistics,contentDetails",
    id: Array.from(published.keys()).join(","),
  });

  const uploads: RecentUpload[] = [];
  for (const v of stats.items ?? []) {
    const publishedAt = published.get(v.id);
    if (!publishedAt) continue; // unpublished / premiere without a date
    uploads.push({
      id: v.id,
      views: parseInt(v.statistics?.viewCount ?? "0") || 0,
      durationSeconds: parseDuration(v.contentDetails?.duration),
      publishedAt,
    });
  }
  return uploads;
}

/** Uploads playlist of a channel: "UC…" → "UU…" (used when the API didn't return it). */
export function deriveUploadsPlaylistId(channelId: string): string | null {
  return channelId.startsWith("UC") ? `UU${channelId.slice(2)}` : null;
}

/**
 * Median views of comparable recent uploads, excluding the video being scored.
 * Returns null when there isn't enough usable history (caller falls back to the
 * channel mean).
 */
export function computeBaseline(
  uploads: RecentUpload[],
  target: { id: string; durationSeconds: number },
  now: number = Date.now()
): Baseline | null {
  const others = uploads.filter((u) => u.id !== target.id);
  const mature = others.filter((u) => getAgeDays(u.publishedAt, now) >= MATURE_AGE_DAYS);
  const pool = mature.length >= MIN_ANY_SAMPLES ? mature : others;

  const targetIsShort = isShortVideo(target.durationSeconds);
  const sameFormat = pool.filter((u) => isShortVideo(u.durationSeconds) === targetIsShort);

  let chosen: RecentUpload[];
  if (sameFormat.length >= MIN_FORMAT_SAMPLES) chosen = sameFormat;
  else if (pool.length >= MIN_ANY_SAMPLES) chosen = pool;
  else return null;

  const m = median(chosen.map((u) => u.views));
  return m > 0 ? { views: m, sampleSize: chosen.length } : null;
}

export interface BaselineChannel {
  id: string;
  uploadsPlaylistId: string;
}

/**
 * Load recent uploads for several channels (cached in Redis when configured).
 * Never throws: a channel that fails is simply absent from the result so the
 * search degrades to the mean-based score. Stops early once quota runs out.
 */
export async function loadChannelUploads(
  channels: BaselineChannel[],
  concurrency = 5
): Promise<Map<string, RecentUpload[]>> {
  const result = new Map<string, RecentUpload[]>();
  let quotaExhausted = false;

  for (let i = 0; i < channels.length && !quotaExhausted; i += concurrency) {
    await Promise.all(
      channels.slice(i, i + concurrency).map(async (ch) => {
        if (quotaExhausted) return;
        try {
          const uploads = await withCache<RecentUpload[]>(
            `chup:v1:${ch.id}`,
            CACHE_TTL_SECONDS,
            () => fetchRecentUploads(ch.uploadsPlaylistId)
          );
          result.set(ch.id, uploads);
        } catch (err) {
          if (err instanceof QuotaExceededError) quotaExhausted = true;
          // other errors: skip this channel, fall back to the mean
        }
      })
    );
  }
  return result;
}

/** Most channels that get a baseline per search (bounds the extra quota to 2× this). */
export const BASELINE_MAX_CHANNELS = 30;

/**
 * Choose which channels get a baseline when quota is limited: the channels
 * whose videos look most like outliers first, since those are the scores whose
 * accuracy matters most.
 */
export function pickBaselineChannels(
  candidates: { channelId: string; naiveRatio: number }[],
  uploadsPlaylists: Map<string, string>,
  maxChannels: number
): BaselineChannel[] {
  const best = new Map<string, number>();
  for (const c of candidates) {
    if (!uploadsPlaylists.has(c.channelId)) continue;
    best.set(c.channelId, Math.max(best.get(c.channelId) ?? 0, c.naiveRatio));
  }
  return Array.from(best.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, Math.max(0, maxChannels))
    .map(([id]) => ({ id, uploadsPlaylistId: uploadsPlaylists.get(id)! }));
}
