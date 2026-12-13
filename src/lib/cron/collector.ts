/**
 * 큐레이션 DB 조회. 수집은 src/lib/collect/ (사전 수집 작업)에서 한다.
 */
import { getPrisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import type { Video, SortOption } from "@/types";
import {
  DEFAULT_ADVANCED,
  dateRangeToTimestamps,
  matchesAdvanced,
  sortVideos,
  type AdvancedFilters,
} from "@/lib/filters";
import { calculateSubscriberRatio, calculateViewsPerDay } from "@/lib/metrics";

/**
 * 큐레이션 DB에서 영상 조회
 */
export interface CuratedQueryParams {
  minScore?: number;
  limit?: number;
  offset?: number;
  categoryId?: string;
  maxAgeDays?: number; // 수집 후 N일 이내만
  sort?: SortOption;
  advanced?: AdvancedFilters;
}

/** Candidates loaded when the sort/filter can't be expressed in SQL (views/day, views/subscribers). */
const IN_MEMORY_CANDIDATES = 1000;

/** BigInt column bounds need whole numbers; round inward so the filter is never looser than asked. */
const lowerBound = (n: number) => BigInt(Math.ceil(n));
const upperBound = (n: number) => BigInt(Math.floor(n));

function buildCuratedWhere(
  minScore: number,
  maxAgeDays: number,
  categoryId: string | undefined,
  a: AdvancedFilters,
  now: number
): Prisma.VideoWhereInput {
  const ageCutoff = now - maxAgeDays * 86400000;
  const { from, to } = dateRangeToTimestamps(a);
  const publishedAt: Prisma.DateTimeFilter = { gte: new Date(Math.max(ageCutoff, from ?? 0)) };
  if (to !== null) publishedAt.lte = new Date(to);

  const where: Prisma.VideoWhereInput = {
    outlierScore: { gte: minScore },
    publishedAt,
  };
  if (categoryId && categoryId !== "all") where.categoryId = categoryId;

  if (a.minViews > 0 || a.maxViews > 0) {
    where.viewCount = {
      ...(a.minViews > 0 ? { gte: lowerBound(a.minViews) } : {}),
      ...(a.maxViews > 0 ? { lte: upperBound(a.maxViews) } : {}),
    };
  }
  if (a.minLikes > 0) where.likeCount = { gte: lowerBound(a.minLikes) };
  if (a.minComments > 0) where.commentCount = { gte: lowerBound(a.minComments) };
  if (a.minEngagement > 0) where.engagementRate = { gte: a.minEngagement };
  if (a.minDurationMin > 0 || a.maxDurationMin > 0) {
    where.durationSeconds = {
      ...(a.minDurationMin > 0 ? { gte: Math.ceil(a.minDurationMin * 60) } : {}),
      ...(a.maxDurationMin > 0 ? { lte: Math.floor(a.maxDurationMin * 60) } : {}),
    };
  }
  return where;
}

function buildCuratedOrderBy(sort: SortOption): Prisma.VideoOrderByWithRelationInput {
  switch (sort) {
    case "views": return { viewCount: "desc" };
    case "engagement": return { engagementRate: { sort: "desc", nulls: "last" } };
    case "recent": return { publishedAt: "desc" };
    default: return { outlierScore: { sort: "desc", nulls: "last" } };
  }
}

export async function getCuratedVideos(params: CuratedQueryParams = {}): Promise<Video[]> {
  const prisma = getPrisma();
  const {
    minScore = 30,
    limit = 50,
    offset = 0,
    categoryId,
    maxAgeDays = 30,
    sort = "outlier",
    advanced = DEFAULT_ADVANCED,
  } = params;

  const now = Date.now();
  // Views/day and views/subscribers aren't columns: load a candidate pool
  // (best outlier scores first), then filter/sort/page in memory.
  const inMemory =
    sort === "velocity" || sort === "subRatio" || advanced.minVelocity > 0 || advanced.minSubRatio > 0;

  const rows = await prisma.video.findMany({
    where: buildCuratedWhere(minScore, maxAgeDays, categoryId, advanced, now),
    include: { channel: true },
    orderBy: buildCuratedOrderBy(inMemory ? "outlier" : sort),
    take: inMemory ? IN_MEMORY_CANDIDATES : limit,
    skip: inMemory ? 0 : offset,
  });

  // Map to Video type
  const videos: Video[] = rows.map((r: typeof rows[number]) => ({
    id: r.id,
    title: r.title,
    thumbnailUrl: r.thumbnailUrl || "",
    channelId: r.channelId,
    channel: {
      id: r.channel.id,
      title: r.channel.title,
      thumbnailUrl: r.channel.thumbnailUrl || "",
      subscriberCount: Number(r.channel.subscriberCount),
      videoCount: r.channel.videoCount,
      totalViews: Number(r.channel.totalViews),
    },
    publishedAt: r.publishedAt.toISOString(),
    viewCount: Number(r.viewCount),
    likeCount: Number(r.likeCount),
    commentCount: Number(r.commentCount),
    duration: r.duration || "PT0S",
    durationSeconds: r.durationSeconds,
    categoryId: r.categoryId || "",
    tags: r.tags,
    description: r.description || "",
    outlierScore: r.outlierScore || 0,
    outlierBadge: (r.outlierBadge || "AVG") as Video["outlierBadge"],
    engagementGrade: (r.engagementGrade || "C") as Video["engagementGrade"],
    engagementRate: r.engagementRate || 0,
    isSuspectedAd: false, // 수집 단계에서 이미 제외됨
    viewsPerDay: calculateViewsPerDay(Number(r.viewCount), r.publishedAt.toISOString(), now),
    subscriberRatio: calculateSubscriberRatio(Number(r.viewCount), Number(r.channel.subscriberCount)),
  }));

  if (!inMemory) return videos;

  const matched = videos.filter((v) => matchesAdvanced(v, advanced, now));
  return sortVideos(matched, sort, now).slice(offset, offset + limit);
}
