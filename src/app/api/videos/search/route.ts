import { NextResponse } from "next/server";
import type { SearchParams } from "@/types";
import { filterMockData } from "@/lib/mock-data";
import { searchVideos } from "@/lib/youtube/service";
import { QuotaExceededError, YouTubeAPIError } from "@/lib/youtube/client";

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

export async function GET(request: Request) {
  try {
    const { searchParams: sp } = new URL(request.url);

    const minScore = parseNonNegativeInt(sp.get("minScore"));

    const params: SearchParams = {
      q: sp.get("q") || "",
      category: sp.get("category") || "all",
      sort: "outlier",
      minScore,
      subRange: "any",
      period: (sp.get("period") || "all") as "7d" | "30d" | "90d" | "365d" | "all",
      duration: "any",
      region: (sp.get("region") || "KR") as SearchParams["region"],
      page: 1,
    };

    const pageToken = sp.get("pageToken") || undefined;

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
