/**
 * videos.list 결과를 점수 매겨 DB에 저장한다. 발견·인기·추적 작업이 함께 쓴다.
 */
import { getPrisma } from "@/lib/prisma";
import { youtubeGet, meterRemaining } from "@/lib/youtube/client";
import type { YouTubeVideoItem, YouTubeVideoResponse } from "@/lib/youtube/types";
import {
  calculateOutlierScore,
  getOutlierBadge,
  calculateEngagementRate,
  getEngagementGrade,
  isSuspectedAd,
} from "@/lib/scoring";
import { parseDuration } from "@/lib/format";
import {
  API_BATCH,
  baselineFor,
  chunk,
  fetchAndSaveChannels,
  pickThumbnail,
  refreshBaselines,
  type BaselineAllowance,
  type ChannelRow,
} from "./channels";
import { nextTrackAt, snapshotSlot, viewsPerHour } from "./schedule";

export type VideoSource = "search" | "popular" | "request";

/** 발견 단계 저장 기준: 공개 3일이 지난 영상은 이 점수 이상만 */
export const COLLECTION_MIN_SCORE = 20;
/** 이 시간 안의 새 영상은 아직 조회수가 안 쌓였으므로 점수와 관계없이 추적한다 */
const FRESH_HOURS = 72;
/** 구독자가 이보다 적은 채널은 노이즈로 보고 제외 */
const MIN_SUBSCRIBERS = 100;
/** 공개 3일이 지난 영상의 최소 조회수 */
const MIN_VIEWS_MATURE = 500;

/** DB 저장 동시 실행 수 (커넥션 풀을 넘지 않도록 제한) */
const DB_CONCURRENCY = 10;

export const VIDEO_PARTS = "snippet,statistics,contentDetails";

async function inChunks<T>(items: T[], size: number, fn: (item: T) => Promise<unknown>) {
  for (let i = 0; i < items.length; i += size) {
    await Promise.all(items.slice(i, i + size).map(fn));
  }
}

/** videos.list로 영상 상세를 가져온다 (50개당 1유닛). */
export async function fetchVideoItems(ids: string[]): Promise<YouTubeVideoItem[]> {
  const items: YouTubeVideoItem[] = [];
  for (const batch of chunk(ids, API_BATCH)) {
    const res = await youtubeGet<YouTubeVideoResponse>("videos", { part: VIDEO_PARTS, id: batch.join(",") });
    items.push(...(res.items ?? []));
  }
  return items;
}

/** API 영상 + 채널 행으로 저장할 값과 점수를 만든다. */
export function scoreVideo(item: YouTubeVideoItem, channel: ChannelRow, now: Date) {
  const viewCount = parseInt(item.statistics?.viewCount) || 0;
  const likeCount = parseInt(item.statistics?.likeCount) || 0;
  const commentCount = parseInt(item.statistics?.commentCount) || 0;
  const durationSeconds = parseDuration(item.contentDetails?.duration);
  const subscriberCount = Number(channel.subscriberCount);

  const outlierScore = calculateOutlierScore(
    viewCount,
    Number(channel.totalViews),
    channel.videoCount,
    likeCount,
    commentCount,
    subscriberCount,
    item.snippet.publishedAt,
    baselineFor(channel, durationSeconds)
  );
  const engagementRate = calculateEngagementRate(viewCount, likeCount, commentCount);

  return {
    viewCount,
    likeCount,
    commentCount,
    subscriberCount,
    outlierScore,
    isAd: isSuspectedAd(viewCount, likeCount, commentCount),
    data: {
      title: item.snippet.title,
      thumbnailUrl: pickThumbnail(item.snippet.thumbnails, `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`),
      viewCount: BigInt(viewCount),
      likeCount: BigInt(likeCount),
      commentCount: BigInt(commentCount),
      duration: item.contentDetails?.duration || "PT0S",
      durationSeconds,
      categoryId: item.snippet.categoryId,
      tags: item.snippet.tags || [],
      description: item.snippet.description,
      outlierScore,
      outlierBadge: getOutlierBadge(outlierScore),
      engagementRate,
      engagementGrade: getEngagementGrade(engagementRate),
      lastFetchedAt: now,
    },
  };
}

/** 새로 발견한 영상을 저장할지: 노이즈 채널·광고 의심 제외, 오래된 영상은 이미 떡상 중인 것만 */
export function worthTracking(
  s: Pick<ReturnType<typeof scoreVideo>, "subscriberCount" | "isAd" | "outlierScore" | "viewCount">,
  publishedAt: Date,
  now: Date
): boolean {
  if (s.subscriberCount < MIN_SUBSCRIBERS || s.isAd) return false;
  const ageHours = (now.getTime() - publishedAt.getTime()) / 3_600_000;
  if (ageHours < FRESH_HOURS) return true;
  return s.outlierScore >= COLLECTION_MIN_SCORE && s.viewCount >= MIN_VIEWS_MATURE;
}

/** 스냅샷 한 줄 저장 (같은 칸이면 최신 값으로 덮어쓴다) */
async function saveSnapshot(
  videoId: string,
  publishedAt: Date,
  now: Date,
  counts: { viewCount: number; likeCount: number; commentCount: number }
) {
  const { granularity, bucket } = snapshotSlot(publishedAt, now);
  const values = {
    viewCount: BigInt(counts.viewCount),
    likeCount: BigInt(counts.likeCount),
    commentCount: BigInt(counts.commentCount),
    capturedAt: now,
  };
  await getPrisma().videoSnapshot.upsert({
    where: { videoId_granularity_bucket: { videoId, granularity, bucket } },
    update: values,
    create: { videoId, granularity, bucket, ...values },
  });
}

export interface IngestStats {
  received: number;
  saved: number;
  newVideos: number;
  skipped: number;
  newChannels: number;
  baselines: number;
  /** 기준선 계산에 실제로 쓴 유닛 (Redis 캐시 적중은 0) */
  baselineUnits: number;
}

/**
 * 발견·인기 목록에서 받은 영상을 저장한다.
 * - DB에 없는 채널은 channels.list로 가져온다.
 * - 기준선이 없는 채널은 `baseline`이 허락하는 만큼만 계산한다. 못 한 채널은 채널 평균으로
 *   점수를 매기고, 추적 중인 영상이 있으면 채널 작업이 나중에 기준선을 채운다.
 * - 이미 추적 중인 영상은 값만 갱신하고, 새 영상은 기준을 통과한 것만 추적을 시작한다.
 */
export async function ingestDiscovered(
  items: YouTubeVideoItem[],
  source: VideoSource,
  now: Date,
  baseline: BaselineAllowance
): Promise<IngestStats> {
  const prisma = getPrisma();
  const stats: IngestStats = {
    received: items.length,
    saved: 0,
    newVideos: 0,
    skipped: 0,
    newChannels: 0,
    baselines: 0,
    baselineUnits: 0,
  };
  if (items.length === 0) return stats;

  // 1. 채널: DB에 없는 것만 API로
  const channelIds = Array.from(new Set(items.map((i) => i.snippet.channelId)));
  const known = await prisma.channel.findMany({ where: { id: { in: channelIds } }, select: { id: true } });
  const knownIds = new Set(known.map((c) => c.id));
  const missing = channelIds.filter((id) => !knownIds.has(id));
  if (missing.length) stats.newChannels = (await fetchAndSaveChannels(missing)).length;

  // 2. 기준선이 없는 채널: 떡상 후보가 많은 채널부터
  const needBaseline = await prisma.channel.findMany({
    where: { id: { in: channelIds }, baselineUpdatedAt: null, uploadsPlaylistId: { not: null } },
    select: { id: true, uploadsPlaylistId: true, totalViews: true, videoCount: true },
  });
  if (needBaseline.length) {
    const bestRatio = new Map<string, number>();
    for (const item of items) {
      const ch = needBaseline.find((c) => c.id === item.snippet.channelId);
      if (!ch) continue;
      const mean = Number(ch.totalViews) / Math.max(1, ch.videoCount);
      const ratio = (parseInt(item.statistics?.viewCount) || 0) / Math.max(1, mean);
      bestRatio.set(ch.id, Math.max(bestRatio.get(ch.id) ?? 0, ratio));
    }
    needBaseline.sort((a, b) => (bestRatio.get(b.id) ?? 0) - (bestRatio.get(a.id) ?? 0));
    const before = meterRemaining();
    stats.baselines = await refreshBaselines(needBaseline, now.getTime(), baseline);
    const after = meterRemaining();
    if (Number.isFinite(before)) stats.baselineUnits = before - after;
  }

  // 3. 점수 계산 후 저장
  const channels = new Map(
    (await prisma.channel.findMany({ where: { id: { in: channelIds } } })).map((c) => [c.id, c])
  );
  const existing = new Map(
    (
      await prisma.video.findMany({
        where: { id: { in: items.map((i) => i.id) } },
        select: { id: true, viewCount: true, lastFetchedAt: true },
      })
    ).map((v) => [v.id, v])
  );

  await inChunks(items, DB_CONCURRENCY, async (item) => {
    const channel = channels.get(item.snippet.channelId);
    if (!channel) {
      stats.skipped++;
      return;
    }
    const publishedAt = new Date(item.snippet.publishedAt);
    const scored = scoreVideo(item, channel, now);
    const prev = existing.get(item.id);

    if (!prev && !worthTracking(scored, publishedAt, now)) {
      stats.skipped++;
      return;
    }

    const rate = prev
      ? viewsPerHour({ viewCount: Number(prev.viewCount), at: prev.lastFetchedAt }, scored.viewCount, now)
      : null;
    const tracking = {
      lastTrackedAt: now,
      // 추적 중인 영상의 일정은 추적 작업이 정한다. 새 영상만 여기서 시작.
      ...(prev ? {} : { nextTrackAt: nextTrackAt(publishedAt, now) }),
      ...(rate !== null ? { viewsPerHour: rate } : {}),
    };

    await prisma.video.upsert({
      where: { id: item.id },
      update: { ...scored.data, ...tracking },
      create: {
        id: item.id,
        channelId: channel.id,
        publishedAt,
        source,
        discoveredAt: now,
        ...scored.data,
        ...tracking,
      },
    });
    await saveSnapshot(item.id, publishedAt, now, scored);
    stats.saved++;
    if (!prev) stats.newVideos++;
  });

  return stats;
}

export interface TrackStats {
  tracked: number;
  removed: number;
  finished: number;
}

/**
 * 추적 중인 영상을 다시 가져와 갱신한다. 채널 정보는 DB 값(채널 작업이 매일 갱신)을 쓴다.
 * API가 돌려주지 않은 영상(삭제·비공개)은 DB에서도 지운다.
 */
export async function trackVideos(ids: string[], now: Date): Promise<TrackStats> {
  const prisma = getPrisma();
  const stats: TrackStats = { tracked: 0, removed: 0, finished: 0 };
  if (ids.length === 0) return stats;

  const items = await fetchVideoItems(ids);
  const returned = new Set(items.map((i) => i.id));
  const gone = ids.filter((id) => !returned.has(id));
  if (gone.length) {
    stats.removed = (await prisma.video.deleteMany({ where: { id: { in: gone } } })).count;
  }

  const rows = await prisma.video.findMany({
    where: { id: { in: Array.from(returned) } },
    select: { id: true, publishedAt: true, viewCount: true, lastFetchedAt: true, channel: true },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));

  await inChunks(items, DB_CONCURRENCY, async (item) => {
    const row = byId.get(item.id);
    if (!row) return;
    const scored = scoreVideo(item, row.channel, now);
    const rate = viewsPerHour({ viewCount: Number(row.viewCount), at: row.lastFetchedAt }, scored.viewCount, now);
    const next = nextTrackAt(row.publishedAt, now);
    await prisma.video.update({
      where: { id: item.id },
      data: {
        ...scored.data,
        lastTrackedAt: now,
        nextTrackAt: next,
        ...(rate !== null ? { viewsPerHour: rate } : {}),
      },
    });
    await saveSnapshot(item.id, row.publishedAt, now, scored);
    stats.tracked++;
    if (!next) stats.finished++;
  });

  return stats;
}
