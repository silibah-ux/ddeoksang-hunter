import { handleCronRequest } from "@/lib/collect/route";
import { runPopular } from "@/lib/collect/jobs";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** 사전 수집 작업: popular (일정과 내용은 src/lib/collect/jobs.ts 참고) */
export function GET(request: Request) {
  return handleCronRequest(request, runPopular);
}
