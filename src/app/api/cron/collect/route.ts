import { handleCronRequest } from "@/lib/collect/route";
import { runDiscover } from "@/lib/collect/jobs";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * 예전 일일 수집 엔드포인트. 이제 발견 작업(/api/cron/discover)과 같다.
 * 하루에 한 번만 실제로 검색하므로 두 경로가 모두 호출돼도 쿼터를 두 번 쓰지 않는다.
 */
export function GET(request: Request) {
  return handleCronRequest(request, runDiscover);
}
