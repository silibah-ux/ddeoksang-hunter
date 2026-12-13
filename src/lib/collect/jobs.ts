/**
 * 사전 수집 작업 5개. 각 작업은 /api/cron/<이름> 엔드포인트가 호출한다.
 *
 * | 작업     | 주기           | 하는 일                                                   |
 * |----------|----------------|-----------------------------------------------------------|
 * | discover | 하루 1회       | 키워드 search.list로 새 영상 발견                          |
 * | popular  | 1시간          | mostPopular 목록(전체 매시간, 카테고리별 3시간마다)        |
 * | track    | 10분           | nextTrackAt이 지난 영상을 videos.list로 갱신, 스냅샷 저장  |
 * | channels | 하루 1회       | 구독자 수 갱신, 오래된 채널 기준선 다시 계산               |
 * | cleanup  | 하루 1회       | 시간별 스냅샷을 일별로 합치기, 30일 지난 데이터 삭제       |
 */
import { getPrisma } from "@/lib/prisma";
import { youtubeGet, QuotaExceededError, YouTubeAPIError } from "@/lib/youtube/client";
import type { YouTubeSearchResponse, YouTubeVideoResponse } from "@/lib/youtube/types";
import { CATEGORIES, REGION_OPTIONS } from "@/lib/constants";
import { API_BATCH, chunk, fetchAndSaveChannels, refreshBaselines } from "./channels";
import { fetchVideoItems, ingestDiscovered, trackVideos, VIDEO_PARTS } from "./ingest";
import { runJob, skipIfDoneToday, skipIfRunning, skipWhen, type JobContext } from "./runs";
import { HOURLY_SNAPSHOT_HOURS, TRACK_MAX_AGE_DAYS } from "./schedule";

const DAY_MS = 86_400_000;

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/** 쿼터·예산이 바닥났으면 남은 작업을 멈춰야 한다 */
function isOutOfQuota(err: unknown): boolean {
  return err instanceof QuotaExceededError;
}

function addStats(ctx: JobContext, prefix: string, stats: object) {
  for (const [k, v] of Object.entries(stats)) {
    if (typeof v === "number") ctx.count(`${prefix}${k[0].toUpperCase()}${k.slice(1)}`, v);
  }
}

// ---------------------------------------------------------------------------
// discover: 키워드 검색으로 새 영상 발견 (하루 1회)

/** 발견 검색 범위: 최근 7일 안에 공개된 영상 */
const DISCOVER_WINDOW_DAYS = 7;
/** 사용자 요청 키워드를 하루에 최대 몇 개까지 검색할지 */
const MAX_REQUEST_KEYWORDS = 10;
/** 사용자 요청 키워드는 마지막 요청 후 이 기간 동안만 검색한다 */
export const REQUEST_KEYWORD_TTL_DAYS = 14;

export function runDiscover() {
  return runJob(
    "discover",
    { skipIf: skipWhen(skipIfRunning("discover", 10 * 60_000), skipIfDoneToday("discover")) },
    async (ctx) => {
      const prisma = getPrisma();
      const seeds = await prisma.keyword.findMany({
        where: { active: true, source: "seed" },
        orderBy: { id: "asc" },
      });
      const requests = await prisma.keyword.findMany({
        where: {
          active: true,
          source: "request",
          lastRequestedAt: { gte: new Date(ctx.now.getTime() - REQUEST_KEYWORD_TTL_DAYS * DAY_MS) },
        },
        orderBy: [{ requestCount: "desc" }, { lastRequestedAt: "desc" }],
        take: MAX_REQUEST_KEYWORDS,
      });
      const publishedAfter = new Date(ctx.now.getTime() - DISCOVER_WINDOW_DAYS * DAY_MS).toISOString();

      for (const kw of [...seeds, ...requests]) {
        if (!ctx.hasTime()) {
          ctx.errors.push(`time budget reached before "${kw.keyword}"`);
          break;
        }
        try {
          const lang = REGION_OPTIONS.find((r) => r.value === kw.region)?.lang;
          const search = await youtubeGet<YouTubeSearchResponse>("search", {
            part: "snippet",
            type: "video",
            maxResults: "50",
            q: kw.keyword,
            order: "relevance",
            regionCode: kw.region,
            ...(lang ? { relevanceLanguage: lang } : {}),
            publishedAfter,
          });
          const ids = search.items.map((i) => i.id.videoId).filter((id): id is string => !!id);
          const items = await fetchVideoItems(ids);
          const source = kw.source === "request" ? "request" : "search";
          addStats(ctx, "", await ingestDiscovered(items, source, ctx.now));
          await prisma.keyword.update({ where: { id: kw.id }, data: { lastSearchedAt: ctx.now } });
          ctx.count("keywords");
        } catch (err) {
          ctx.errors.push(`[${kw.keyword}] ${errorMessage(err)}`);
          if (isOutOfQuota(err)) break;
        }
      }
    }
  );
}

// ---------------------------------------------------------------------------
// popular: 인기 급상승 목록 (1시간)

const POPULAR_REGION = "KR";
/** 전체 인기 목록 페이지 수 (50개씩, 최대 200개) */
const POPULAR_PAGES = 4;
/** 카테고리별 인기 목록은 이 시간 간격(UTC 시 기준)으로만 가져온다 */
const POPULAR_CATEGORY_EVERY_HOURS = 3;

export function runPopular() {
  return runJob("popular", { skipIf: skipIfRunning("popular", 30 * 60_000) }, async (ctx) => {
    const lists: { label: string; categoryId?: string; pages: number }[] = [
      { label: "all", pages: POPULAR_PAGES },
    ];
    if (ctx.now.getUTCHours() % POPULAR_CATEGORY_EVERY_HOURS === 0) {
      for (const c of CATEGORIES) if (c.id !== "all") lists.push({ label: c.id, categoryId: c.id, pages: 1 });
    }

    for (const list of lists) {
      if (!ctx.hasTime()) break;
      let pageToken: string | undefined;
      try {
        for (let page = 0; page < list.pages; page++) {
          const res = await youtubeGet<YouTubeVideoResponse & { nextPageToken?: string }>("videos", {
            part: VIDEO_PARTS,
            chart: "mostPopular",
            regionCode: POPULAR_REGION,
            maxResults: "50",
            ...(list.categoryId ? { videoCategoryId: list.categoryId } : {}),
            ...(pageToken ? { pageToken } : {}),
          });
          addStats(ctx, "", await ingestDiscovered(res.items ?? [], "popular", ctx.now));
          ctx.count("pages");
          pageToken = res.nextPageToken;
          if (!pageToken) break;
        }
      } catch (err) {
        // 인기 차트가 없는 카테고리는 404/400을 돌려준다: 그 카테고리만 건너뛴다
        if (err instanceof YouTubeAPIError && !isOutOfQuota(err) && list.categoryId) {
          ctx.count("categoriesWithoutChart");
          continue;
        }
        ctx.errors.push(`[popular ${list.label}] ${errorMessage(err)}`);
        if (isOutOfQuota(err)) break;
      }
    }
  });
}

// ---------------------------------------------------------------------------
// track: 추적 일정이 된 영상 갱신 (10분)

/** 한 번 실행에 갱신할 최대 영상 수 (50개당 1유닛) */
const TRACK_MAX_PER_RUN = 5000;

export function runTrack() {
  return runJob("track", { skipIf: skipIfRunning("track") }, async (ctx) => {
    const prisma = getPrisma();
    const due = await prisma.video.findMany({
      where: { nextTrackAt: { lte: ctx.now } },
      orderBy: { nextTrackAt: "asc" },
      take: TRACK_MAX_PER_RUN,
      select: { id: true },
    });
    ctx.count("due", due.length);

    for (const batch of chunk(due.map((v) => v.id), API_BATCH)) {
      if (!ctx.hasTime()) {
        ctx.errors.push("time budget reached; remaining videos stay due");
        break;
      }
      try {
        addStats(ctx, "", await trackVideos(batch, ctx.now));
      } catch (err) {
        ctx.errors.push(errorMessage(err));
        if (isOutOfQuota(err)) break;
      }
    }
  });
}

// ---------------------------------------------------------------------------
// channels: 채널 정보·기준선 갱신 (하루 1회)

/** 기준선을 이 기간마다 다시 계산한다 (정책상 30일 안에는 갱신) */
const BASELINE_REFRESH_DAYS = 14;

export function runChannels() {
  return runJob(
    "channels",
    { skipIf: skipWhen(skipIfRunning("channels", 10 * 60_000), skipIfDoneToday("channels")) },
    async (ctx) => {
      const prisma = getPrisma();
      const channels = await prisma.channel.findMany({
        orderBy: { lastFetchedAt: "asc" },
        select: { id: true },
      });

      try {
        for (const ids of chunk(channels.map((c) => c.id), API_BATCH)) {
          if (!ctx.hasTime()) break;
          ctx.count("refreshed", (await fetchAndSaveChannels(ids)).length);
        }

        // 기준선: 추적 중인 영상이 있는 채널 중 오래된 것부터, 떡상 점수가 높은 채널 우선
        const stale = await prisma.channel.findMany({
          where: {
            uploadsPlaylistId: { not: null },
            videos: { some: { nextTrackAt: { not: null } } },
            OR: [
              { baselineUpdatedAt: null },
              { baselineUpdatedAt: { lt: new Date(ctx.now.getTime() - BASELINE_REFRESH_DAYS * DAY_MS) } },
            ],
          },
          select: { id: true, uploadsPlaylistId: true, videos: { select: { outlierScore: true } } },
        });
        const best = (c: (typeof stale)[number]) => Math.max(0, ...c.videos.map((v) => v.outlierScore ?? 0));
        stale.sort((a, b) => best(b) - best(a));
        if (ctx.hasTime()) ctx.count("baselines", await refreshBaselines(stale, ctx.now.getTime()));
      } catch (err) {
        ctx.errors.push(errorMessage(err));
      }
    }
  );
}

// ---------------------------------------------------------------------------
// cleanup: 스냅샷 합치기·30일 보관 정책 (하루 1회, API 사용 없음)

/** 데이터 보관 기간. YouTube 정책: 비승인 데이터·통계는 30일 넘게 저장하지 않는다. */
export const RETENTION_DAYS = TRACK_MAX_AGE_DAYS;

export function runCleanup() {
  return runJob("cleanup", { skipIf: skipIfRunning("cleanup", 10 * 60_000) }, async (ctx) => {
    const prisma = getPrisma();
    const cutoff = new Date(ctx.now.getTime() - RETENTION_DAYS * DAY_MS);
    // timestamp(3) 칼럼(UTC 값, 시간대 없음)과 비교하므로 ISO 문자열을 timestamp로 넘긴다.
    // Date를 그대로 넘기면 세션 시간대가 UTC가 아닐 때 어긋난다.
    const hourlyCutoff = new Date(ctx.now.getTime() - HOURLY_SNAPSHOT_HOURS * 3_600_000).toISOString();

    // 1. 공개 72시간이 지난 영상의 시간별 스냅샷 → 하루의 마지막 값만 일별로 남기기
    ctx.count(
      "dailyRollups",
      await prisma.$executeRaw`
        INSERT INTO "VideoSnapshot" ("videoId", "granularity", "bucket", "viewCount", "likeCount", "commentCount", "capturedAt")
        SELECT DISTINCT ON (s."videoId", date_trunc('day', s."bucket"))
               s."videoId", 'day', date_trunc('day', s."bucket"), s."viewCount", s."likeCount", s."commentCount", s."capturedAt"
        FROM "VideoSnapshot" s
        JOIN "Video" v ON v."id" = s."videoId"
        WHERE s."granularity" = 'hour' AND v."publishedAt" < ${hourlyCutoff}::timestamp(3)
        ORDER BY s."videoId", date_trunc('day', s."bucket"), s."bucket" DESC
        ON CONFLICT ("videoId", "granularity", "bucket") DO NOTHING`
    );
    ctx.count(
      "hourlyDeleted",
      await prisma.$executeRaw`
        DELETE FROM "VideoSnapshot" s
        USING "Video" v
        WHERE v."id" = s."videoId" AND s."granularity" = 'hour' AND v."publishedAt" < ${hourlyCutoff}::timestamp(3)`
    );

    // 2. 30일 지난 스냅샷·영상 삭제 (공개 30일이 지났거나 30일 동안 갱신되지 않은 영상)
    ctx.count("snapshotsDeleted", (await prisma.videoSnapshot.deleteMany({ where: { bucket: { lt: cutoff } } })).count);
    ctx.count(
      "videosDeleted",
      (
        await prisma.video.deleteMany({
          where: { OR: [{ publishedAt: { lt: cutoff } }, { lastFetchedAt: { lt: cutoff } }] },
        })
      ).count
    );

    // 3. 영상이 하나도 없는 채널 삭제
    ctx.count(
      "channelsDeleted",
      (await prisma.channel.deleteMany({ where: { videos: { none: {} } } })).count
    );

    // 4. 한동안 요청이 없는 사용자 요청 키워드는 끈다
    ctx.count(
      "keywordsDeactivated",
      (
        await prisma.keyword.updateMany({
          where: {
            source: "request",
            active: true,
            lastRequestedAt: { lt: new Date(ctx.now.getTime() - REQUEST_KEYWORD_TTL_DAYS * DAY_MS) },
          },
          data: { active: false },
        })
      ).count
    );

    // 5. 오래된 실행 기록 삭제
    ctx.count(
      "runsDeleted",
      (await prisma.collectionRun.deleteMany({ where: { startedAt: { lt: cutoff } } })).count
    );
  });
}
