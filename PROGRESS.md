# PROGRESS.md

REVIEW.md의 FAIL 3건 수정 작업 진행 기록.

- [x] README.md 재작성 — boilerplate 제거, 맨 위에 `npm run dev`, 셋업/환경변수/DB 스크립트/배포 안내
- [x] PLAN.md 보존 기간 30일 → 90일 — `collector.ts:RETENTION_DAYS=90` 및 Privacy 페이지(line 62)와 일치시킴
- [x] 쿼터 graceful 메시지 — `QuotaExceededError` 신규 클래스, search 라우트가 403 + `{error:"QUOTA_EXCEEDED", message:...}` 반환. 두 경로로 트리거: (1) `service.ts`의 사전 체크(`getRemainingQuota < 102`), (2) `client.ts`가 YouTube 응답 본문의 `reason: quotaExceeded`/`dailyLimitExceeded` 감지(backup 키 fallback 포함). UI(`page.tsx:245`)는 이미 403→"YouTube API 할당량을 초과했습니다" 메시지 노출하던 핸들러 존재. 새 라이브러리 추가 없음.
- [x] #2 outlier 임계값 필터 — `route.ts`에서 `minScore` URL 파라미터를 파싱해 응답 직전 `videos.filter(v => v.outlierScore >= minScore)` 적용. 캐시 키는 그대로 유지(`q/category/period/region`) → cache hit율 영향 없음. 실증: `?minScore=999` → 0건, `?minScore=30` → 1건, `?minScore=0` → 45건.
- [x] #8 PLAN.md 표기 정리 — ★ → ♥ 3곳, 30일 → 90일 2곳 (라인 24, 34, 46, 64) 일괄 수정. UI는 HeartIcon, RETENTION_DAYS=90, Privacy 페이지 모두 일치.
- [x] #12 모바일 헤더 — 작은 뷰포트(<sm/640px)에서 네비 텍스트 라벨(`탐색`/`큐레이션`/`즐겨찾기`)을 `hidden sm:inline`으로 숨기고 아이콘만 표시. 탐색 링크에 SearchIcon 신규 추가(기존엔 아이콘 없어 텍스트 가리면 빈 버튼이 됐을 것), 각 링크에 aria-label로 접근성 보강. 브랜드 텍스트 `text-lg sm:text-xl`, BETA 배지 `hidden sm:inline`, 패딩·gap 모바일 축소. 새 라이브러리 없음.

## 2026-10-08 — 보안·정책 대응 및 A버전 기능 강화

배경: YouTube 위반 보고서(2026-06-30)로 쿼터가 회수됨 → A버전(현재, 내부용·접근 제한)과 B버전(정책 준수, 외부용)으로 분리 개발하기로 결정. 상세는 메모리 `outlierscope-a-b-split`.

- [x] Supabase `rls_disabled_in_public` 경고 해결 — `_prisma_migrations` RLS 마이그레이션 추가, 프로덕션은 SQL Editor로 직접 적용
- [x] Prisma 클라이언트 싱글턴(프로덕션 커넥션 누수), 검색 API 입력 검증 + IP 레이트리밋(30/분), 썸네일 누락 방어
- [x] 쿼터를 키별·태평양 날짜 기준으로 추적, 프로덕션 목 데이터 폴백 차단, cron 실패 시 500 + 시간 예산
- [x] `.vercelignore` 추가(CLI 배포 시 `.env*` 업로드 방지), curated 오류 응답에서 내부 메시지 제거
- [x] 접근 제한: Vercel Authentication "All Deployments" (크론은 통과함 — 확인)
- [x] 백업 API 키 환경변수 제거(III.D.1.c 대응)
- [x] 지표: 채널 최근 업로드 중앙값 기준선(`lib/youtube/baseline.ts`), 일평균 조회수, 구독자 대비 조회수
- [x] 필터 11종 + 정렬 2종(`lib/filters.ts`), 큐레이션은 서버 쿼리에서 필터링(스키마 변경 없음)
- [x] cron 08:30 UTC(17:30 KST)로 이동 — 쿼터 초기화 직후
- 검증: `npx tsx scripts/verify-metrics.ts` (순수 로직 63개). 나머지(서비스/DB/브라우저)는 임시 스크립트로 수행.

미확인/다음:
- 새 기준선 호출을 실제 YouTube 응답으로 검증(쿼터 초기화 후, KST 16:00 이후)
- Google Cloud 콘솔에서 실제 일일 쿼터 한도 확인(추적 사용량 ~1.3K인데 `quotaExceeded`)
- 점수 분포 확인 후 배지 임계값(100/50/25) 조정 검토
- B버전 설계 시작
