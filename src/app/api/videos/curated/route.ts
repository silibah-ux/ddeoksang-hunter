import { NextResponse } from "next/server";
import { getCuratedVideos } from "@/lib/cron/collector";
import { parseAdvancedParams } from "@/lib/filters";
import type { SortOption } from "@/types";

const SORT_VALUES: readonly string[] = ["outlier", "views", "engagement", "recent", "velocity", "subRatio"];

// DB 읽기는 동적
export const dynamic = "force-dynamic";

/**
 * Cron으로 수집된 큐레이션 영상 조회 (YouTube API 소모 없음)
 */
/** 쿼리 파라미터를 안전하게 숫자로 변환. 기본값 또는 검증 실패 시 null 반환 */
function parseIntParam(
  value: string | null,
  defaultValue: number,
  min = 0,
  max = Number.MAX_SAFE_INTEGER
): number | null {
  if (value === null) return defaultValue;
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return Math.floor(n);
}

export async function GET(request: Request) {
  try {
    const { searchParams: sp } = new URL(request.url);

    const minScore = parseIntParam(sp.get("minScore"), 30, 0, 10000);
    const limit = parseIntParam(sp.get("limit"), 50, 1, 200);
    const offset = parseIntParam(sp.get("offset"), 0, 0, 10000);
    const maxAgeDays = parseIntParam(sp.get("maxAgeDays"), 30, 1, 3650);

    // 400: 잘못된 파라미터
    if (minScore === null || limit === null || offset === null || maxAgeDays === null) {
      return NextResponse.json(
        { error: "잘못된 파라미터입니다. minScore/limit/offset/maxAgeDays는 양수여야 합니다." },
        { status: 400 }
      );
    }

    const categoryId = sp.get("category") || undefined;

    const sort = sp.get("sort") || "outlier";
    if (!SORT_VALUES.includes(sort)) {
      return NextResponse.json({ error: "잘못된 sort 값입니다." }, { status: 400 });
    }

    const advanced = parseAdvancedParams(sp);
    if (advanced.error) {
      return NextResponse.json({ error: advanced.error }, { status: 400 });
    }

    const videos = await getCuratedVideos({
      minScore,
      limit,
      offset,
      categoryId,
      maxAgeDays,
      sort: sort as SortOption,
      advanced: advanced.value,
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
      },
      { status: 500 }
    );
  }
}
