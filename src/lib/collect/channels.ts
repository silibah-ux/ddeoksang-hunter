/**
 * 채널 정보와 채널 기준선(최근 업로드 조회수 중앙값)을 DB에 두고 관리한다.
 * 기준선을 DB에 두면 추적할 때 API를 더 쓰지 않고도 점수를 다시 계산할 수 있다.
 */
import type { Channel as ChannelRow } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";
import { youtubeGet, meterRemaining } from "@/lib/youtube/client";
import type { YouTubeChannelResponse, YouTubeChannelItem, YouTubeThumbnails } from "@/lib/youtube/types";
import {
  BASELINE_QUOTA_PER_CHANNEL,
  MATURE_AGE_DAYS,
  MIN_ANY_SAMPLES,
  MIN_FORMAT_SAMPLES,
  deriveUploadsPlaylistId,
  loadChannelUploads,
  type RecentUpload,
} from "@/lib/youtube/baseline";
import { getAgeDays, isShortVideo, median } from "@/lib/metrics";

export type { ChannelRow };

/** YouTube API가 한 번에 받는 ID 수 */
export const API_BATCH = 50;

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export function pickThumbnail(thumbnails: YouTubeThumbnails | undefined, fallback = ""): string {
  return (
    thumbnails?.maxres?.url ||
    thumbnails?.standard?.url ||
    thumbnails?.high?.url ||
    thumbnails?.medium?.url ||
    thumbnails?.default?.url ||
    fallback
  );
}

function channelData(ch: YouTubeChannelItem) {
  return {
    title: ch.snippet.title,
    thumbnailUrl: pickThumbnail(ch.snippet.thumbnails),
    subscriberCount: BigInt(parseInt(ch.statistics.subscriberCount) || 0),
    videoCount: parseInt(ch.statistics.videoCount) || 0,
    totalViews: BigInt(parseInt(ch.statistics.viewCount) || 0),
    uploadsPlaylistId: ch.contentDetails?.relatedPlaylists?.uploads ?? deriveUploadsPlaylistId(ch.id),
    lastFetchedAt: new Date(),
  };
}

/** channels.list로 채널 정보를 가져와 저장한다 (50개당 1유닛). 받은 채널 ID 목록을 돌려준다. */
export async function fetchAndSaveChannels(channelIds: string[]): Promise<string[]> {
  const prisma = getPrisma();
  const saved: string[] = [];
  for (const ids of chunk(channelIds, API_BATCH)) {
    const res = await youtubeGet<YouTubeChannelResponse>("channels", {
      part: "snippet,statistics,contentDetails",
      id: ids.join(","),
    });
    for (const ch of res.items ?? []) {
      const data = channelData(ch);
      await prisma.channel.upsert({
        where: { id: ch.id },
        update: data,
        create: { id: ch.id, ...data },
      });
      saved.push(ch.id);
    }
  }
  return saved;
}

/** 형식별 기준선 요약. computeBaseline과 같은 규칙(3일 이상 된 업로드 우선)을 쓴다. */
export function summarizeUploads(uploads: RecentUpload[], now: number) {
  const mature = uploads.filter((u) => getAgeDays(u.publishedAt, now) >= MATURE_AGE_DAYS);
  const pool = mature.length >= MIN_ANY_SAMPLES ? mature : uploads;
  const shorts = pool.filter((u) => isShortVideo(u.durationSeconds));
  const longs = pool.filter((u) => !isShortVideo(u.durationSeconds));
  const views = (list: RecentUpload[]) => (list.length ? median(list.map((u) => u.views)) : null);
  return {
    baselineShortViews: views(shorts),
    baselineShortCount: shorts.length,
    baselineLongViews: views(longs),
    baselineLongCount: longs.length,
    baselineAnyViews: views(pool),
    baselineAnyCount: pool.length,
    baselineUpdatedAt: new Date(now),
  };
}

/** 이 영상에 쓸 기준선. 같은 형식 표본이 충분하면 그것, 아니면 전체, 그것도 부족하면 undefined(채널 평균으로 대체). */
export function baselineFor(
  channel: Pick<
    ChannelRow,
    | "baselineShortViews"
    | "baselineShortCount"
    | "baselineLongViews"
    | "baselineLongCount"
    | "baselineAnyViews"
    | "baselineAnyCount"
  >,
  durationSeconds: number
): number | undefined {
  const short = isShortVideo(durationSeconds);
  const sameViews = short ? channel.baselineShortViews : channel.baselineLongViews;
  const sameCount = short ? channel.baselineShortCount : channel.baselineLongCount;
  if (sameViews && (sameCount ?? 0) >= MIN_FORMAT_SAMPLES) return sameViews;
  if (channel.baselineAnyViews && (channel.baselineAnyCount ?? 0) >= MIN_ANY_SAMPLES) {
    return channel.baselineAnyViews;
  }
  return undefined;
}

export interface BaselineAllowance {
  /** 이만큼은 남겨 둔다 (뒤에 이어질 검색·목록 호출용) */
  reserve?: number;
  /** 기준선에 쓸 최대 유닛 */
  max?: number;
}

/**
 * 채널 기준선을 계산해 저장한다 (채널당 2유닛, Redis 캐시가 있으면 0).
 * 남은 예산에서 `reserve`를 빼고 `max`를 넘지 않는 만큼만 처리한다. 처리한 채널 수를 돌려준다.
 */
export async function refreshBaselines(
  channels: Pick<ChannelRow, "id" | "uploadsPlaylistId">[],
  now: number,
  { reserve = 0, max = Infinity }: BaselineAllowance = {}
): Promise<number> {
  const units = Math.min(max, meterRemaining() - reserve);
  const affordable = Number.isFinite(units)
    ? Math.floor(Math.max(0, units) / BASELINE_QUOTA_PER_CHANNEL)
    : channels.length;
  const targets = channels
    .filter((c) => c.uploadsPlaylistId)
    .slice(0, affordable)
    .map((c) => ({ id: c.id, uploadsPlaylistId: c.uploadsPlaylistId! }));
  if (targets.length === 0) return 0;

  const uploads = await loadChannelUploads(targets);
  const prisma = getPrisma();
  for (const [id, list] of Array.from(uploads.entries())) {
    await prisma.channel.update({ where: { id }, data: summarizeUploads(list, now) });
  }
  return uploads.size;
}
