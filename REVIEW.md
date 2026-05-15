# REVIEW.md — QA Evaluation of OutlierScope (6차)

평가 일자: 2026-05-15
평가자 환경: macOS, Docker Postgres + 로컬 SRH+Redis 구성, Playwright + 시스템 Chrome.
평가 방식: README 절차 → curl smoke + edge cases (negative/non-numeric param) → SRH 환경에서 cache/quota 실증 → Playwright 5개 뷰포트(320 포함) + 모달 close-on-Escape + 즐겨찾기 add→remove 원복 + i18n 전 페이지 토글.

## 0. README 셋업
정상 셋업 후 `Ready in <1s`. **PASS**.

---

## 1. 체크리스트 항목별 판정

### [PASS] #1 키워드 검색이 outlier 점수가 매겨진 영상 그리드를 반환한다
- `/api/videos/search?q=음식` → 45 videos, `outlierScore=100.9 MEGA C`
- Stress: 의미 없는 키워드 (`zzznoexist_<ts>abc`) → HTTP 200 + 빈 배열 (graceful)
- Playwright UI: 12 썸네일 렌더

### [PASS] #2 카테고리·기간·outlier 임계값 필터
- 카테고리: `?category=10` → 모든 결과 `categoryId=10`
- 기간: `?period=7d` → 2026-05-08~2026-05-15 (7일)
- 임계값: `?minScore=999` → 0건
- Edge cases: `?minScore=-1` 및 `?minScore=abc` → `parseNonNegativeInt`(route.ts:17-21)가 0으로 fallback → 45건 정상 반환

### [PASS] #3 배지/등급 시각 구분
컴포넌트·데이터·렌더 모두 정상.

### [PASS] #4 영상 카드 클릭 시 상세 모달
- 클릭 → `[role="dialog"]` 1
- Escape 키 → dialog 0 (cleanup 동작)

### [PASS] #5 YouTube 원본 링크
- href `youtube.com/watch?v=...` 확인
- **rel="noopener noreferrer"** 속성 포함 (탭재킹 방지)

### [PASS] #6 매일 03:00 KST cron
`{path:"/api/cron/collect", schedule:"0 18 * * *"}` UTC = KST 03:00.

### [PASS] #7 /curated
페이지 200, API 17 videos.

### [PASS] #8 ♥ 즐겨찾기 토글
- 12 add 버튼
- add 클릭 → 해제 클릭 → localStorage = `[]` (idempotent 동작 확인)
- 다시 add → reload → 영속

### [PASS] #9 /favorites localStorage 영속
reload 후 localStorage 유지, /favorites 페이지 1 썸네일 표시.

### [PASS] #10 Redis 캐시 hit
- 1st (cold): 1243ms / 124,417 bytes
- 2nd (warm): **22.3ms** / 124,417 bytes (diff 0)
- 56배 차이.

### [PASS] #11 쿼터 graceful 메시지
quota=9999 강제 → HTTP 403 in **7.4ms**, body `{"error":"QUOTA_EXCEEDED","message":"…"}`. 카운터 9999 유지(YouTube 미호출).

### [PASS] #12 모바일·데스크탑 반응형
5 뷰포트 측정 (이번엔 320px iPhone SE 1세대 포함):

| width | headerW | headerOverflow | bodyOverflow |
|-------|---------|----------------|--------------|
| 320 | 320 | false | **false** |
| 375 | 375 | false | false |
| 414 | 414 | false | false |
| 768 | 768 | false | false |
| 1280 | 1280 | false | false |

body 가로 overflow 도 0건.

### [PASS] #13 Privacy / Terms 노출
- `/privacy` HTTP 200, 21,126 bytes
- `/terms` HTTP 200, 22,965 bytes

### [PASS] #14 90일 자동 삭제
- `collector.ts:35` `RETENTION_DAYS = 90`
- Privacy KO line 69 "수집 시점 기준 90일" / EN line 222-223 "90 days from the last fetch"
- PLAN 3곳 모두 90일 통일

(Privacy 의 라인 65 "최대 30일"·라인 160 "30일 전 공지" 는 각각 서비스 로그 / 변경 공지의 별개 정책 — 영상 데이터 retention 과 무관)

### [PASS] #15 RLS PostgREST 차단
`Channel=true Video=true` 로컬 DB 확인.

---

## 2. 보너스 — i18n 누락 발견 (체크리스트 외 / 진행 중인 기능)

i18n 토글을 EN 으로 두고 5개 페이지를 순회 측정:

| 페이지 | h1 | 잔존 한글 텍스트 노드 수 |
|--------|----|--------------------------|
| / | "Hunt down outlier videos 🎯" | 18 |
| /curated | "Today's outliers 🔥" | 128 |
| /favorites | "My hunt log 📝" | 24 |
| /privacy | "Privacy Policy" | 18 |
| /terms | "Terms of Service" | 18 |

각 페이지의 "잔존 한글" 정체를 TreeWalker 로 추적해보면 두 종류로 나뉨:

**A. 의도된 한글 (불가피)**
- 브랜드 로고 "떡상" / "헌터"
- YouTube 콘텐츠(`<h3>` 비디오 제목, 채널명) — 원본 데이터

**B. 누락된 번역 (FOLLOW-UP 필요)**

1. **Footer (`src/components/layout/footer.tsx`)** — 모든 페이지 하단에 노출됨
   - 라인 11: `© 2026 떡상헌터 · YouTube 공식 파트너 아님 · 모든 영상은 YouTube 소유`
   - 라인 14: `데이터 보관: 90일 미갱신 영상 자동 삭제 · 새로고침: 24시간`
   - 라인 22: `<Link href="/privacy">개인정보처리방침</Link>`
   - 라인 30: `<Link href="/terms">이용약관</Link>`
   - 라인 38: `<a href="mailto:...">문의</a>`
   - 이전 i18n 작업 시 footer 컴포넌트가 빠져 있었음

2. **formatRelativeTime (`src/lib/format.ts`)** — 모든 영상 카드·모달의 발행시점 표시
   - 라인 22~27: `${years}년 전 / ${months}개월 전 / ${days}일 전 / ${hours}시간 전 / ${minutes}분 전 / 방금 전`
   - locale 무관 하드코딩 → EN 모드에서도 "16일 전"·"3일 전" 그대로 노출

위 두 항목은 PLAN 의 "완성의 정의" 체크리스트에 들어 있지 않으므로 본 평가의 verdict 에 영향 주지 않음. 그러나 직전 라운드에서 "i18n 전 표면 적용 완료" 라고 표현한 것은 **부정확** 했음 — Footer 와 relative time 두 군데가 누락.

/curated 의 잔존 한글이 128 로 크게 보이는 건 12개 비디오 카드 × (제목+채널명+"N일 전" + 푸터) 누적분 때문. 다른 페이지는 카드 수가 적거나(/favorites=1) 푸터만 노출.

---

## 3. 판정 집계

| 항목 | 6차 |
|------|-----|
| README 셋업 | PASS |
| #1 outlier 점수 그리드 | PASS |
| #2 필터 | PASS |
| #3 배지·등급 | PASS |
| #4 카드 클릭 모달 (+ Escape 닫기) | PASS |
| #5 YouTube 원본 링크 (+ rel 보안) | PASS |
| #6 03:00 KST cron | PASS |
| #7 /curated | PASS |
| #8 ♥ 즐겨찾기 토글 (idempotent) | PASS |
| #9 /favorites localStorage 영속 | PASS |
| #10 Redis 캐시 hit | PASS |
| #11 쿼터 graceful 메시지 | PASS |
| #12 모바일 반응형 (320~1280) | PASS |
| #13 Privacy / Terms | PASS |
| #14 90일 자동 삭제 | PASS |
| #15 RLS PostgREST 차단 | PASS |

- **PASS 16 / PARTIAL 0 / FAIL 0**

회차 흐름: 1차 9P/4Pt/3F → 2차 13P/3Pt/0F → 3차~6차 16P/0Pt/0F (유지)

이번 라운드 신규 검증 항목 (negative/non-numeric param fallback, rel="noopener" 보안, 320px 뷰포트, modal Escape close, favorite add→remove idempotent) 모두 정상.

---

## 4. 후속 권고 (체크리스트 밖)

i18n 전 표면 적용 마무리:
1. `src/components/layout/footer.tsx` 5개 한글 문자열을 `useLocale` + messages 로 전환 (footer 메시지 그룹 신설)
2. `src/lib/format.ts` 의 `formatRelativeTime` 함수가 locale 을 받아 영문 표현으로도 출력하도록 수정 (예: `2 days ago` / `just now`). server-component 에서도 호출 가능해야 하니 함수 시그니처에 `locale` 인자 추가 권장.

---

VERDICT: SHIP IT
