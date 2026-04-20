import { NextResponse } from "next/server";
import type { SearchParams } from "@/types";
import { filterMockData } from "@/lib/mock-data";
import { searchVideos } from "@/lib/youtube/service";

// This route uses request.url — must be rendered on demand
export const dynamic = "force-dynamic";

function shouldUseMockData(): boolean {
  return (
    process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true" ||
    !process.env.YOUTUBE_API_KEY
  );
}

export async function GET(request: Request) {
  try {
    const { searchParams: sp } = new URL(request.url);

    const params: SearchParams = {
      q: sp.get("q") || "",
      category: sp.get("category") || "all",
      sort: "outlier",
      minScore: 0,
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
      return NextResponse.json({
        videos: result.videos,
        totalCount: result.totalCount,
        hasMore: false,
      });
    }

    const result = await searchVideos(params, pageToken);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Video search error:", error);
    return NextResponse.json(
      { error: "Failed to search videos" },
      { status: 500 }
    );
  }
}
