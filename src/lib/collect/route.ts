/**
 * 수집 크론 엔드포인트 공통 처리: CRON_SECRET 인증, 실행, 결과 응답.
 *
 * Vercel Cron과 Supabase Cron(pg_net) 모두 `Authorization: Bearer <CRON_SECRET>`을 보낸다.
 */
import { NextResponse } from "next/server";
import type { JobResult } from "./runs";

export async function handleCronRequest(
  request: Request,
  run: () => Promise<JobResult>
): Promise<NextResponse> {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 500 });
  }
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await run();
    for (const e of result.errors) console.error(`[cron ${result.job}]`, e);
    // 실행은 됐는데 일부만 실패하면 200 + ok:false. 아무것도 못 했으면 5xx로 실패 표시.
    const nothingDone = !result.skipped && result.errors.length > 0 && Object.keys(result.stats).length === 0;
    return NextResponse.json(
      { ok: result.errors.length === 0, result },
      { status: nothingDone ? 500 : 200 }
    );
  } catch (err) {
    console.error("Cron job error:", err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
