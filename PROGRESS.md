# PROGRESS.md

REVIEW.md의 FAIL 3건 수정 작업 진행 기록.

- [x] README.md 재작성 — boilerplate 제거, 맨 위에 `npm run dev`, 셋업/환경변수/DB 스크립트/배포 안내
- [x] PLAN.md 보존 기간 30일 → 90일 — `collector.ts:RETENTION_DAYS=90` 및 Privacy 페이지(line 62)와 일치시킴
- [x] 쿼터 graceful 메시지 — `QuotaExceededError` 신규 클래스, search 라우트가 403 + `{error:"QUOTA_EXCEEDED", message:...}` 반환. 두 경로로 트리거: (1) `service.ts`의 사전 체크(`getRemainingQuota < 102`), (2) `client.ts`가 YouTube 응답 본문의 `reason: quotaExceeded`/`dailyLimitExceeded` 감지(backup 키 fallback 포함). UI(`page.tsx:245`)는 이미 403→"YouTube API 할당량을 초과했습니다" 메시지 노출하던 핸들러 존재. 새 라이브러리 추가 없음.
- [x] #2 outlier 임계값 필터 — `route.ts`에서 `minScore` URL 파라미터를 파싱해 응답 직전 `videos.filter(v => v.outlierScore >= minScore)` 적용. 캐시 키는 그대로 유지(`q/category/period/region`) → cache hit율 영향 없음. 실증: `?minScore=999` → 0건, `?minScore=30` → 1건, `?minScore=0` → 45건.
- [x] #8 PLAN.md 표기 정리 — ★ → ♥ 3곳, 30일 → 90일 2곳 (라인 24, 34, 46, 64) 일괄 수정. UI는 HeartIcon, RETENTION_DAYS=90, Privacy 페이지 모두 일치.
- [x] #12 모바일 헤더 — 작은 뷰포트(<sm/640px)에서 네비 텍스트 라벨(`탐색`/`큐레이션`/`즐겨찾기`)을 `hidden sm:inline`으로 숨기고 아이콘만 표시. 탐색 링크에 SearchIcon 신규 추가(기존엔 아이콘 없어 텍스트 가리면 빈 버튼이 됐을 것), 각 링크에 aria-label로 접근성 보강. 브랜드 텍스트 `text-lg sm:text-xl`, BETA 배지 `hidden sm:inline`, 패딩·gap 모바일 축소. 새 라이브러리 없음.
