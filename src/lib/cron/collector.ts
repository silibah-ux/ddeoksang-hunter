/**
 * Cron 수집기: 시드 키워드별로 YouTube 검색 → 점수 계산 → DB 저장
 */
import { searchVideos } from "@/lib/youtube/service";
import { getPrisma } from "@/lib/prisma";
import { SEED_KEYWORDS, COLLECTION_MIN_SCORE, COLLECTION_REGION } from "./seed-keywords";
import type { Video } from "@/types";
import type { SearchParams } from "@/types";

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

  for (const seed of SEED_KEYWORDS) {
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

      // DB 저장 (upsert — 중복 방지)
      for (const v of highScore) {
        // Channel upsert
        if (!channelIdsSeenThisRun.has(v.channel.id)) {
          await prisma.channel.upsert({
            where: { id: v.channel.id },
            update: {
              title: v.channel.title,
              thumbnailUrl: v.channel.thumbnailUrl,
              subscriberCount: BigInt(v.channel.subscriberCount),
              videoCount: v.channel.videoCount,
              totalViews: BigInt(v.channel.totalViews),
              lastFetchedAt: new Date(),
            },
            create: {
              id: v.channel.id,
              title: v.channel.title,
              thumbnailUrl: v.channel.thumbnailUrl,
              subscriberCount: BigInt(v.channel.subscriberCount),
              videoCount: v.channel.videoCount,
              totalViews: BigInt(v.channel.totalViews),
            },
          });
          channelIdsSeenThisRun.add(v.channel.id);
          report.channelsSavedCount++;
        }

        // Video upsert
        await prisma.video.upsert({
          where: { id: v.id },
          update: {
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
            lastFetchedAt: new Date(),
          },
          create: {
            id: v.id,
            title: v.title,
            thumbnailUrl: v.thumbnailUrl,
            channelId: v.channel.id,
            publishedAt: new Date(v.publishedAt),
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
          },
        });
        report.videosSavedCount++;
      }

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
}

export async function getCuratedVideos(params: CuratedQueryParams = {}): Promise<Video[]> {
  const prisma = getPrisma();
  const { minScore = 30, limit = 50, offset = 0, categoryId, maxAgeDays = 30 } = params;

  const cutoff = new Date(Date.now() - maxAgeDays * 86400000);

  const rows = await prisma.video.findMany({
    where: {
      outlierScore: { gte: minScore },
      publishedAt: { gte: cutoff },
      ...(categoryId && categoryId !== "all" ? { categoryId } : {}),
    },
    include: { channel: true },
    orderBy: { outlierScore: "desc" },
    take: limit,
    skip: offset,
  });

  // Map to Video type
  return rows.map((r: typeof rows[number]) => ({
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
  }));
}
