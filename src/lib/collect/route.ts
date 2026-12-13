/**
 * 수집 크론 엔드포인트 공통 처리: CRON_SECRET 인증, 실행, 결과 응답.
 *
 * Vercel Cron과 Supabase Cron(pg_net) 모두 `Authorization: Bearer <CRON_SECRET>`을 보낸다.
 * track·popular는 Supabase Cron이 주로 부르고, Supabase가 멈춰도 추적이 완전히 서지 않도록
 * Vercel Cron이 하루 한 번씩 안전망으로도 부른다 (vercel.json).
 */
import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import type { JobResult } from "./runs";

/** 비밀값 내용은 일정 시간에 비교한다 (응답 시간으로 한 글자씩 추측하지 못하게) */
function isAuthorized(header: string | null, secret: string): boolean {
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(header ?? "");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function handleCronRequest(
  request: Request,
  run: () => Promise<JobResult>
): Promise<NextResponse> {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 500 });
  }
  if (!isAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET)) {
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
