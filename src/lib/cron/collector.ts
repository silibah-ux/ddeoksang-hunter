/**
 * Cron 수집기: 시드 키워드별로 YouTube 검색 → 점수 계산 → DB 저장
 */
import { searchVideos } from "@/lib/youtube/service";
import { getPrisma } from "@/lib/prisma";
import { SEED_KEYWORDS, COLLECTION_MIN_SCORE, COLLECTION_REGION } from "./seed-keywords";
import type { Prisma } from "@prisma/client";
import type { Channel, Video, SearchParams, SortOption } from "@/types";
import {
  DEFAULT_ADVANCED,
  dateRangeToTimestamps,
  matchesAdvanced,
  sortVideos,
  type AdvancedFilters,
} from "@/lib/filters";
import { calculateSubscriberRatio, calculateViewsPerDay } from "@/lib/metrics";

export interface CollectionReport {
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  keywordsProcessed: number;
  totalVideosFound: number;
  videosSavedCount: number;
  channelsSavedCount: number;
  errors: { keyword: string; message: string }[];
  perKeyword: {
    keyword: string;
    found: number;
    saved: number;
  }[];
  cleanup?: CleanupReport;
}

export interface CleanupReport {
  videosDeleted: number;
  channelsDeleted: number;
  cutoffDate: string;
  retentionDays: number;
}

/** 데이터 보관 정책: 90일 이상 미갱신 데이터 자동 삭제 (Google 심사 답변과 일치) */
export const RETENTION_DAYS = 90;

/** 라우트 maxDuration(60s) 안에 정리·응답까지 끝내기 위한 수집 시간 예산 */
const TIME_BUDGET_MS = 45_000;

/** DB upsert 동시 실행 수 (커넥션 풀을 넘지 않도록 제한) */
const DB_CONCURRENCY = 10;

async function inChunks<T>(
  items: T[],
  size: number,
  fn: (item: T) => Promise<unknown>
): Promise<void> {
  for (let i = 0; i < items.length; i += size) {
    await Promise.all(items.slice(i, i + size).map(fn));
  }
}

type Prisma = ReturnType<typeof getPrisma>;

function upsertChannel(prisma: Prisma, channel: Channel) {
  const data = {
    title: channel.title,
    thumbnailUrl: channel.thumbnailUrl,
    subscriberCount: BigInt(channel.subscriberCount),
    videoCount: channel.videoCount,
    totalViews: BigInt(channel.totalViews),
  };
  return prisma.channel.upsert({
    where: { id: channel.id },
    update: { ...data, lastFetchedAt: new Date() },
    create: { id: channel.id, ...data },
  });
}

function upsertVideo(prisma: Prisma, v: Video) {
  const data = {
    title: v.title,
    thumbnailUrl: v.thumbnailUrl,
    viewCount: BigInt(v.viewCount),
    likeCount: BigInt(v.likeCount),
    commentCount: BigInt(v.commentCount),
    duration: v.duration,
    durationSeconds: v.durationSeconds,
    categoryId: v.categoryId,
    tags: v.tags,
    description: v.description,
    outlierScore: v.outlierScore,
    outlierBadge: v.outlierBadge,
    engagementGrade: v.engagementGrade,
    engagementRate: v.engagementRate,
  };
  return prisma.video.upsert({
    where: { id: v.id },
    update: { ...data, lastFetchedAt: new Date() },
    create: {
      id: v.id,
      channelId: v.channel.id,
      publishedAt: new Date(v.publishedAt),
      ...data,
    },
  });
}

/**
 * 시드 키워드 전체 수집 실행
 * Phase 2 A안: 10 키워드 × 100 quota = 약 1,000 quota
 */
export async function runCollection(): Promise<CollectionReport> {
  const startedAt = new Date();
  const report: CollectionReport = {
    startedAt: startedAt.toISOString(),
    finishedAt: "",
    durationMs: 0,
    keywordsProcessed: 0,
    totalVideosFound: 0,
    videosSavedCount: 0,
    channelsSavedCount: 0,
    errors: [],
    perKeyword: [],
  };

  const prisma = getPrisma();
  const channelIdsSeenThisRun = new Set<string>();

  for (let i = 0; i < SEED_KEYWORDS.length; i++) {
    const seed = SEED_KEYWORDS[i];

    // 라우트 maxDuration(60s)을 넘기기 전에 중단 — 남은 키워드는 에러로 기록해 가시화
    if (Date.now() - startedAt.getTime() > TIME_BUDGET_MS) {
      for (const skipped of SEED_KEYWORDS.slice(i)) {
        report.errors.push({
          keyword: skipped.keyword,
          message: "skipped: time budget exceeded",
        });
      }
      break;
    }

    try {
      const params: SearchParams = {
        q: seed.keyword,
        category: "all",
        sort: "outlier",
        minScore: 0,
        subRange: "any",
        period: "30d", // 최근 30일 데이터만 수집 (신선함 유지)
        duration: "any",
        region: COLLECTION_REGION,
        page: 1,
      };

      const result = await searchVideos(params);
      const highScore = result.videos.filter(
        (v) =>
          v.outlierScore >= COLLECTION_MIN_SCORE &&
          !v.isSuspectedAd &&
          v.channel.subscriberCount >= 100 && // 노이즈 채널 제외
          v.viewCount >= 500 // 초저조회 제외
      );

      report.totalVideosFound += result.videos.length;
      report.perKeyword.push({
        keyword: seed.keyword,
        found: result.videos.length,
        saved: highScore.length,
      });

      // DB 저장 (upsert — 중복 방지). 채널 → 영상 순서(FK), 각 단계는 청크 단위 병렬.
      const newChannels = new Map<string, Channel>();
      for (const v of highScore) {
        if (!channelIdsSeenThisRun.has(v.channel.id)) {
          newChannels.set(v.channel.id, v.channel);
        }
      }

      await inChunks(Array.from(newChannels.values()), DB_CONCURRENCY, async (channel) => {
        await upsertChannel(prisma, channel);
        channelIdsSeenThisRun.add(channel.id);
        report.channelsSavedCount++;
      });

      await inChunks(highScore, DB_CONCURRENCY, async (video) => {
        await upsertVideo(prisma, video);
        report.videosSavedCount++;
      });

      report.keywordsProcessed++;
    } catch (err) {
      report.errors.push({
        keyword: seed.keyword,
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // 3. 수집 후 오래된 데이터 정리 (보관 정책 이행)
  try {
    report.cleanup = await cleanupOldData();
  } catch (err) {
    // cleanup 실패는 수집 실패가 아니므로 에러만 기록하고 진행
    report.errors.push({
      keyword: "[cleanup]",
      message: err instanceof Error ? err.message : String(err),
    });
  }

  const finishedAt = new Date();
  report.finishedAt = finishedAt.toISOString();
  report.durationMs = finishedAt.getTime() - startedAt.getTime();

  return report;
}

/**
 * 데이터 보관 정책 실행: 오래된 영상/고아 채널 정리
 *
 * 정책:
 * 1. lastFetchedAt이 RETENTION_DAYS(90일) 이전인 영상 삭제
 *    → YouTube 검색에 계속 노출되는 영상은 cron에서 계속 refresh되므로 살아남음
 *    → 트렌드 지난 영상만 자연스레 정리됨
 * 2. 영상이 0개 남은 채널(고아 채널) 삭제
 */
export async function cleanupOldData(): Promise<CleanupReport> {
  const prisma = getPrisma();
  const cutoffDate = new Date(Date.now() - RETENTION_DAYS * 86400000);

  // 1. 오래된 영상 삭제
  const videosDeleted = await prisma.video.deleteMany({
    where: {
      lastFetchedAt: { lt: cutoffDate },
    },
  });

  // 2. 고아 채널 삭제 (영상이 0개인 채널)
  //    Prisma에서 relation count 기반 삭제는 raw query가 깔끔함
  const orphanChannels = await prisma.channel.findMany({
    where: { videos: { none: {} } },
    select: { id: true },
  });

  let channelsDeleted = 0;
  if (orphanChannels.length > 0) {
    const result = await prisma.channel.deleteMany({
      where: { id: { in: orphanChannels.map((c: { id: string }) => c.id) } },
    });
    channelsDeleted = result.count;
  }

  return {
    videosDeleted: videosDeleted.count,
    channelsDeleted,
    cutoffDate: cutoffDate.toISOString(),
    retentionDays: RETENTION_DAYS,
  };
}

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
