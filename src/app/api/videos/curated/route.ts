import { NextResponse } from "next/server";
import { getCuratedVideos } from "@/lib/cron/collector";

// DB 읽기는 동적
export const dynamic = "force-dynamic";

/**
 * Cron으로 수집된 큐레이션 영상 조회 (YouTube API 소모 없음)
 */
export async function GET(request: Request) {
  try {
    const { searchParams: sp } = new URL(request.url);
    const minScore = Number(sp.get("minScore") || "30");
    const limit = Math.min(Number(sp.get("limit") || "50"), 200);
    const offset = Number(sp.get("offset") || "0");
    const categoryId = sp.get("category") || undefined;
    const maxAgeDays = Number(sp.get("maxAgeDays") || "30");

    const videos = await getCuratedVideos({
      minScore,
      limit,
      offset,
      categoryId,
      maxAgeDays,
    });

    return NextResponse.json({
      videos,
      totalCount: videos.length,
      hasMore: videos.length === limit,
      source: "curated",
    });
  } catch (err) {
    console.error("Curated query error:", err);
    return NextResponse.json(
      {
        error: "큐레이션 DB 조회 실패 — Cron이 아직 실행되지 않았거나 DB 연결에 문제가 있을 수 있습니다.",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
