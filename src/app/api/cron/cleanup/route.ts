import { NextResponse } from "next/server";
import { cleanupOldData } from "@/lib/cron/collector";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/**
 * 수동 cleanup 엔드포인트.
 * 정기 cleanup은 /api/cron/collect 내부에서 자동 수행됨.
 * 이 엔드포인트는 디버깅/수동 실행용.
 */
export async function GET(request: Request) {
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
    const report = await cleanupOldData();
    return NextResponse.json({ ok: true, report });
  } catch (err) {
    console.error("Cleanup error:", err);
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
