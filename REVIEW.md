# REVIEW.md — QA Evaluation of OutlierScope (5차)

평가 일자: 2026-05-15
평가자 환경: macOS, Docker Postgres + 로컬 SRH(serverless-redis-http)+Redis 로 Upstash 호환 캐시 구성, Playwright + 시스템 Chrome.
평가 방식: README 절차로 셋업 → curl로 API/페이지 호출 → 로컬 DB/Redis 직접 검사 → Playwright 로 4개 뷰포트·모달·즐겨찾기·언어 토글 실측.

## 0. README 셋업

`README.md` 절차로 정상 셋업, `Ready in <1s`. **PASS**.

## 1. 체크리스트 항목별 판정

### 핵심 기능 (MVP)

#### [PASS] #1 키워드 검색이 outlier 점수가 매겨진 영상 그리드를 반환한다
`/api/videos/search?q=음식` → 45 videos, 첫 결과 `outlierScore=100.9 outlierBadge=MEGA engagementGrade=C`. Playwright 검증에서도 그리드에 12개 썸네일 정상 렌더.

#### [PASS] #2 카테고리·기간·outlier 임계값 필터가 동작한다
- 카테고리: `?category=10` → 모든 결과 `categoryId=10`
- 기간: `?period=7d` → 2026-05-09~2026-05-15 (오늘 기준 7일)
- 임계값: `?minScore=999` → 0건. `route.ts:35-58`의 post-cache 필터 정상 동작.

#### [PASS] #3 outlier 배지(MEGA/HIGH/GOOD/AVG)와 engagement 등급이 카드에 시각적으로 구분된다
배지 컴포넌트 + 응답 데이터 + 카드/모달 렌더 모두 정상.

#### [PASS] #4 영상 카드 클릭 시 상세 모달이 열린다
Playwright: 첫 카드 클릭 → `[role="dialog"]` 1건. 모달 내부 풀 메타데이터 렌더.

#### [PASS] #5 YouTube 원본 링크
모달에 `a[href*="youtube.com/watch"]` 1건 확인.

---

### 큐레이션 자동화

#### [PASS] #6 매일 03:00 KST cron
`vercel.json` → `{path: "/api/cron/collect", schedule: "0 18 * * *"}`. UTC 18 = KST 03.

#### [PASS] #7 /curated 노출
페이지 HTTP 200, API 17 videos.

---

### 즐겨찾기

#### [PASS] #8 ♥ 토글
12 add 버튼, 클릭 → localStorage 760 chars JSON. (PLAN 표기 ♥ ↔ UI HeartIcon 일치)

#### [PASS] #9 /favorites localStorage 영속
reload 후에도 localStorage 유지, /favorites 페이지에서 저장된 영상 1건 노출.

---

### 성능·운영

#### [PASS] #10 Redis 캐시 hit
로컬 SRH+Redis 환경:
- 1st (cold): 1142ms / 125,267 bytes
- 2nd (warm): **23.2ms** / 125,267 bytes (diff 0)
- 약 49배 차이, 응답 동일

#### [PASS] #11 쿼터 graceful 메시지
`quota:today=9999` 강제 후 신규 키워드 검색:
```
HTTP=403 time=0.008149s
{"error":"QUOTA_EXCEEDED","message":"오늘의 YouTube API 할당량을 모두 사용했습니다. 자정(태평양 시간) 이후 다시 시도해주세요."}
```
8ms만에 사전 차단, 카운터 9999 유지(YouTube 미호출).

#### [PASS] #12 모바일·데스크탑 반응형
4 뷰포트 모두 header overflow=false:
- 375 → 375, 414 → 414, 768 → 768, 1280 → 1280
- `hidden sm:inline` 으로 <640px nav 라벨 축소.

---

### 컴플라이언스·보안

#### [PASS] #13 Privacy / Terms 노출
- `/privacy` HTTP 200, 21,126 bytes
- `/terms` HTTP 200, 22,965 bytes

(이전 평가 대비 크기 감소 — server/client 컴포넌트 분리로 SSR 출력 형식 변경됐으나 콘텐츠는 11개 섹션/조항 그대로 보존, 추가로 EN 토글까지 지원.)

#### [PASS] #14 90일 자동 삭제
collector.ts:35 `RETENTION_DAYS = 90`, Privacy 페이지·PLAN 모두 90일 일치.

#### [PASS] #15 RLS PostgREST 차단
`Channel=true Video=true` 로컬 DB 직접 확인. 마이그레이션·정책 0건 적용 상태 유지.

---

## 2. 보너스 — i18n 전면 적용 확인 (체크리스트 외)

5차 시점의 i18n 적용 페이지 일괄 토글 검증 (locale=en 설정 후 각 페이지 h1):

| 경로 | h1 (EN) |
|------|---------|
| / | "Hunt down outlier videos 🎯" |
| /curated | "Today's outliers 🔥" |
| /favorites | "My hunt log 📝" |
| /privacy | "Privacy Policy" |
| /terms | "Terms of Service" |

5개 페이지 본문 모두 i18n 토글 정상 반응. 헤더의 KO/EN 버튼은 "클릭 시 전환될 대상" convention (KO 상태 → "EN", EN 상태 → "KO"). 직전 라운드에서 신규 추가된 /privacy /terms 도 server-component(metadata) + client-content 분리 패턴으로 정상 작동, EN 본문 상단에 "This English version is provided for convenience. The Korean version is the legally binding text." disclaimer 포함.

남은 KO-only: `layout.tsx` 의 metadata title/description (SSR 정적, locale routing 도입 시 분리 가능).

---

## 3. 판정 집계

| 항목 | 5차 |
|------|-----|
| README 셋업 | PASS |
| #1 outlier 점수 그리드 | PASS |
| #2 필터 | PASS |
| #3 배지·등급 | PASS |
| #4 카드 클릭 모달 | PASS |
| #5 YouTube 원본 링크 | PASS |
| #6 03:00 KST cron | PASS |
| #7 /curated | PASS |
| #8 ♥ 즐겨찾기 토글 | PASS |
| #9 /favorites localStorage | PASS |
| #10 Redis 캐시 hit | PASS |
| #11 쿼터 graceful 메시지 | PASS |
| #12 모바일 반응형 | PASS |
| #13 Privacy / Terms | PASS |
| #14 90일 자동 삭제 | PASS |
| #15 RLS PostgREST 차단 | PASS |

- **PASS 16 / PARTIAL 0 / FAIL 0**

회차 흐름: 1차 9P/4Pt/3F → 2차 13P/3Pt/0F → 3차 16P/0Pt/0F → 4차 16P/0Pt/0F → **5차 16P/0Pt/0F (유지)**

이번 라운드 신규 작업(`/privacy` `/terms` 본문 i18n)은 PLAN 의 "완성의 정의" 범위 밖이지만, 회귀 0건으로 16개 항목 모두 PASS 유지.

---

VERDICT: SHIP IT
