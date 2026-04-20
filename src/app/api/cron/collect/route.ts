import { NextResponse } from "next/server";
import { runCollection } from "@/lib/cron/collector";

// Cron 엔드포인트는 매번 실행되어야 함
export const dynamic = "force-dynamic";
export const maxDuration = 60; // Vercel Hobby plan 최대 60초

/**
 * Vercel Cron 엔드포인트
 * vercel.json의 crons 설정이 이 URL을 주기적으로 호출함.
 *
 * 인증: Vercel Cron은 자동으로 Authorization: Bearer <CRON_SECRET> 헤더를 붙여줌
 * https://vercel.com/docs/cron-jobs/manage-cron-jobs#securing-cron-jobs
 */
export async function GET(request: Request) {
  // Vercel Cron 인증
  const authHeader = request.headers.get("authorization");
  const expectedAuth = `Bearer ${process.env.CRON_SECRET}`;

  if (!process.env.CRON_SECRET) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured" },
      { status: 500 }
    );
  }

  if (authHeader !== expectedAuth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const report = await runCollection();
    return NextResponse.json({
      ok: true,
      report,
    });
  } catch (err) {
    console.error("Cron collection error:", err);
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
