# REVIEW.md — QA Evaluation of OutlierScope (8차)

평가 일자: 2026-05-15
평가자 환경: macOS, Docker Postgres + 로컬 SRH+Redis, Playwright + 시스템 Chrome.
평가 방식: README 셋업 → curl smoke → SRH 환경에서 cache/quota 실증 → Playwright 4 뷰포트 + 모달 + 즐겨찾기 + EN i18n leak 측정.

## 0. README 셋업
정상 셋업, dev 서버 즉시 기동. **PASS**.

## 1. 체크리스트 항목별 판정

### [PASS] #1 키워드 검색 outlier 점수 그리드
`/api/videos/search?q=음식` → 45 videos, 첫 결과 score=100.9 MEGA. UI 12 썸네일 정상.

### [PASS] #2 카테고리·기간·outlier 임계값 필터
- `?category=10` → 결과 모두 categoryId=10
- `?minScore=999` → 0건 (서버 단 필터링)

### [PASS] #3 배지·등급 시각 구분
컴포넌트 + 데이터 + 렌더 정상.

### [PASS] #4 카드 클릭 모달
dialog 0→1, Escape→0.

### [PASS] #5 YouTube 원본 링크
`youtube.com/watch?v=...`, rel="noopener noreferrer" 유지.

### [PASS] #6 매일 03:00 KST cron
`{path:"/api/cron/collect", schedule:"0 18 * * *"}`.

### [PASS] #7 /curated
페이지 200, API 17 videos.

### [PASS] #8 ♥ 즐겨찾기 토글
add 클릭 → localStorage 2201 chars.

### [PASS] #9 /favorites localStorage 영속
reload → localStorage 유지 → /favorites 1 썸네일.

### [PASS] #10 Redis 캐시 hit
- 1st (cold): 1426ms / 125,266 bytes
- 2nd (warm): **23ms** / 125,266 bytes (diff 0)
- ~62× faster.

### [PASS] #11 쿼터 graceful 메시지
quota=9999 → HTTP 403 in 9.3ms, body `{"error":"QUOTA_EXCEEDED","message":"…"}`.

### [PASS] #12 모바일·데스크탑 반응형
4 뷰포트 (320/375/768/1280) 모두 header + body overflow=false.

### [PASS] #13 Privacy / Terms 노출
`/privacy` 200, `/terms` 200.

### [PASS] #14 90일 자동 삭제
`RETENTION_DAYS = 90`, PLAN·Privacy 일치.

### [PASS] #15 RLS PostgREST 차단
`Channel=true Video=true` 로컬 DB 확인.

---

## 2. 보너스 — i18n leak 재확인

EN 모드에서 4개 페이지 leak 측정 (YouTube 콘텐츠/브랜드 제외):

| 페이지 | h1 (EN) | leak |
|--------|---------|------|
| /curated | "Today's outliers 🔥" | 0 |
| /favorites | "My hunt log 📝" | 0 |
| /privacy | "Privacy Policy" | 0 |
| /terms | "Terms of Service" | 0 |

7차에 처리한 footer + relativeTime 마무리 작업 회귀 없음.

---

## 3. 판정 집계

| 항목 | 8차 |
|------|-----|
| README 셋업 | PASS |
| #1~#15 (16개) | 모두 PASS |

**PASS 16 / PARTIAL 0 / FAIL 0**

회차 흐름: 1차 9P/4Pt/3F → 2차 13P/3Pt/0F → 3~8차 16P/0Pt/0F (유지)

---

VERDICT: SHIP IT
