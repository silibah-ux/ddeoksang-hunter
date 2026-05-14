# PROGRESS.md

REVIEW.md의 FAIL 3건 수정 작업 진행 기록.

- [x] README.md 재작성 — boilerplate 제거, 맨 위에 `npm run dev`, 셋업/환경변수/DB 스크립트/배포 안내
- [x] PLAN.md 보존 기간 30일 → 90일 — `collector.ts:RETENTION_DAYS=90` 및 Privacy 페이지(line 62)와 일치시킴
- [x] 쿼터 graceful 메시지 — `QuotaExceededError` 신규 클래스, search 라우트가 403 + `{error:"QUOTA_EXCEEDED", message:...}` 반환. 두 경로로 트리거: (1) `service.ts`의 사전 체크(`getRemainingQuota < 102`), (2) `client.ts`가 YouTube 응답 본문의 `reason: quotaExceeded`/`dailyLimitExceeded` 감지(backup 키 fallback 포함). UI(`page.tsx:245`)는 이미 403→"YouTube API 할당량을 초과했습니다" 메시지 노출하던 핸들러 존재. 새 라이브러리 추가 없음.
