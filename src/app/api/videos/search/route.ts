import { NextResponse } from "next/server";
import type { SearchParams } from "@/types";
import { filterMockData } from "@/lib/mock-data";
import { searchVideos } from "@/lib/youtube/service";
import { QuotaExceededError, YouTubeAPIError } from "@/lib/youtube/client";
import { checkRateLimit } from "@/lib/redis";
import { CATEGORIES, PERIOD_OPTIONS, REGION_OPTIONS } from "@/lib/constants";

// This route uses request.url — must be rendered on demand
export const dynamic = "force-dynamic";

function shouldUseMockData(): boolean {
  return (
    process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true" ||
    !process.env.YOUTUBE_API_KEY
  );
}

function parseNonNegativeInt(raw: string | null): number {
  if (!raw) return 0;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

// Each uncached search costs ~102 YouTube quota units (of 10,000/day), so the
// inputs that form the cache key are validated against whitelists. Arbitrary
// values would bypass the cache and let anyone drain the daily quota.
const MAX_QUERY_LENGTH = 100;
const PAGE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{1,200}$/;
const CATEGORY_IDS: readonly string[] = CATEGORIES.map((c) => c.id);
const PERIOD_VALUES: readonly string[] = PERIOD_OPTIONS.map((p) => p.value);
const REGION_VALUES: readonly string[] = REGION_OPTIONS.map((r) => r.value);

// Fixed window per client IP. The UI makes up to 3 requests per search.
const RATE_LIMIT_MAX = 30;
const RATE_LIMIT_WINDOW_SECONDS = 60;

function badRequest(message: string) {
  return NextResponse.json({ error: "INVALID_PARAMS", message }, { status: 400 });
}

function getClientIp(request: Request): string {
  const real = request.headers.get("x-real-ip");
  if (real) return real.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "unknown";
}

export async function GET(request: Request) {
  try {
    const limit = await checkRateLimit(
      "search",
      getClientIp(request),
      RATE_LIMIT_MAX,
      RATE_LIMIT_WINDOW_SECONDS
    );
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "RATE_LIMITED", message: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
      );
    }

    const { searchParams: sp } = new URL(request.url);

    const minScore = parseNonNegativeInt(sp.get("minScore"));

    const q = (sp.get("q") || "").trim().replace(/\s+/g, " ");
    if (q.length > MAX_QUERY_LENGTH) {
      return badRequest(`검색어는 ${MAX_QUERY_LENGTH}자 이하여야 합니다.`);
    }

    const category = sp.get("category") || "all";
    if (!CATEGORY_IDS.includes(category)) return badRequest("잘못된 category 값입니다.");

    const period = sp.get("period") || "all";
    if (!PERIOD_VALUES.includes(period)) return badRequest("잘못된 period 값입니다.");

    const region = sp.get("region") || "KR";
    if (!REGION_VALUES.includes(region)) return badRequest("잘못된 region 값입니다.");

    const pageToken = sp.get("pageToken") || undefined;
    if (pageToken && !PAGE_TOKEN_PATTERN.test(pageToken)) {
      return badRequest("잘못된 pageToken 값입니다.");
    }

    const params: SearchParams = {
      q,
      category,
      sort: "outlier",
      minScore,
      subRange: "any",
      period: period as SearchParams["period"],
      duration: "any",
      region: region as SearchParams["region"],
      page: 1,
    };

    if (shouldUseMockData()) {
      // In mock mode, return all videos (no pagination limit)
      const result = filterMockData({ ...params, page: 1 });
      const videos =
        minScore > 0
          ? result.videos.filter((v) => (v.outlierScore ?? 0) >= minScore)
          : result.videos;
      return NextResponse.json({
        videos,
        totalCount: videos.length,
        hasMore: false,
      });
    }

    const result = await searchVideos(params, pageToken);
    const videos =
      minScore > 0
        ? result.videos.filter((v) => (v.outlierScore ?? 0) >= minScore)
        : result.videos;
    return NextResponse.json({
      ...result,
      videos,
      totalCount: videos.length,
    });
  } catch (error) {
    if (error instanceof QuotaExceededError) {
      return NextResponse.json(
        {
          error: "QUOTA_EXCEEDED",
          message:
            "오늘의 YouTube API 할당량을 모두 사용했습니다. 자정(태평양 시간) 이후 다시 시도해주세요.",
        },
        { status: 403 }
      );
    }
    if (error instanceof YouTubeAPIError) {
      console.error("YouTube API error:", error.status, error.message);
      return NextResponse.json(
        { error: "YouTube API failed", status: error.status },
        { status: error.status >= 400 && error.status < 600 ? error.status : 502 }
      );
    }
    console.error("Video search error:", error);
    return NextResponse.json(
      { error: "Failed to search videos" },
      { status: 500 }
    );
  }
}
