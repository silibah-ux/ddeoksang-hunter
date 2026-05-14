# REVIEW.md — QA Evaluation of OutlierScope (3차)

평가 일자: 2026-05-14
평가자 환경: macOS, Docker Postgres + 로컬 SRH(serverless-redis-http)+Redis로 Upstash 호환 캐시 임시 구성, Playwright + 시스템 Chrome 으로 실제 브라우저 렌더링. 평가 종료 후 환경 원복.
평가 방식: README 절차로 셋업 → curl 로 API/페이지 직접 호출 → 로컬 DB/Redis 직접 검사 → Playwright 로 모달/즐겨찾기/모바일 뷰포트 실측 → 소스 코드 정적 검증.

## 0. 셋업 — README 추적

`README.md` 1번부터 따라간 결과 `Ready in 994ms` 정상 기동. 사전 조건(Docker 데몬, `npm install`, `.env.local`, YouTube API 키)도 모두 명시되어 있어 신입 QA가 그대로 따라갈 수 있음. **PASS**.

---

## 1. 체크리스트 항목별 판정

### 핵심 기능 (MVP)

#### [PASS] #1 키워드 검색이 outlier 점수가 매겨진 영상 그리드를 반환한다

`GET /api/videos/search?q=음식` → 45개 영상, 첫 결과 `outlierScore=100.9`, `outlierBadge="MEGA"`, `engagementGrade="C"`.

#### [PASS] #2 카테고리·기간·outlier 임계값 필터가 동작한다

이전 2차 평가의 PARTIAL(서버가 minScore 무시) 해소. 본 평가 실증:

| 호출 | 결과 |
|------|------|
| `?category=10` | count=50, 모든 categoryId={'10'} |
| `?period=7d` | count=50, 날짜 범위 2026-05-08~2026-05-14 (오늘 기준 7일) |
| `?minScore=0` | count=45 |
| `?minScore=30` | count=1, min outlierScore=100.9 |
| `?minScore=999` | **count=0** ← 서버에서 실제 필터링됨 |

`src/app/api/videos/search/route.ts:17-22, 35-58` 의 `parseNonNegativeInt` + 응답 직전 `videos.filter(v => (v.outlierScore ?? 0) >= minScore)` 적용. 캐시 키는 `q/category/period/region` 유지 → cache hit 율 영향 없음.

#### [PASS] #3 outlier 배지(MEGA/HIGH/GOOD/AVG)와 engagement 등급(S/A+/A/B/C)이 카드에 시각적으로 구분된다

`src/components/video/outlier-badge.tsx`, `engagement-badge.tsx` 존재, API 응답에 `outlierBadge="MEGA"`, `engagementGrade="C"` 포함, 카드와 모달 양쪽에서 렌더(`video-detail-modal.tsx:90-91`).

#### [PASS] #4 영상 카드 클릭 시 상세 모달이 열린다

Playwright 실측:
- `/` 에 진입 → "음식" 검색 → API 200 → 12 썸네일 로드
- 첫 카드 클릭 → `[role="dialog"]` 개수 0→1
- 모달 내부에 풀 메타데이터(`video-detail-modal.tsx:36~155` — title, channel, duration, badges, tags, 점수 시각화 모두 렌더)

#### [PASS] #5 영상 카드/모달에서 YouTube 원본 링크로 이동한다

모달 오픈 시 `a[href*="youtube.com/watch"]` 1건 검출. `video-detail-modal.tsx:79` `href={`https://www.youtube.com/watch?v=${video.id}`}`.

---

### 큐레이션 자동화

#### [PASS] #6 매일 03:00 KST에 cron이 큐레이션 풀을 갱신한다

`vercel.json` cron 설정 `{ path: "/api/cron/collect", schedule: "0 18 * * *" }` — UTC 18:00 = KST 03:00.

#### [PASS] #7 /curated에서 검색 없이 큐레이션된 영상을 본다

페이지 HTTP 200, `/api/videos/curated` 응답 17개 영상.

---

### 즐겨찾기

#### [PASS] #8 영상의 ♥ 버튼을 눌러 즐겨찾기에 추가·해제한다

Playwright 실측:
- 초기 카드 12개 각각 `aria-label="즐겨찾기 추가"` (HeartIcon outline)
- 첫 카드의 ♥ 추가 클릭 → `localStorage["outlierscope:favorites:v1"]` = 2201 chars JSON
- /favorites 진입 → "즐겨찾기 해제" 버튼 1건 검출
- 해제 클릭 → localStorage = `[]` 로 비워짐

2차에서 지적된 PLAN ★ ↔ UI ♥ 표기 불일치도 PLAN 측 ♥ 로 정정 완료(`PLAN.md:24,64`).

#### [PASS] #9 /favorites에서 저장한 영상을 본다 (localStorage 영속)

Playwright 실측: 추가 → reload → localStorage 키 그대로 유지(PERSISTED) → /favorites 페이지에서 썸네일 1건 정상 표시. `src/hooks/use-favorites.ts:14-31` SSR-safe + cross-tab `storage` 이벤트 sync.

---

### 성능·운영

#### [PASS] #10 동일 검색어는 Redis 캐시에서 응답해 YouTube API 쿼터를 소모하지 않는다

로컬 SRH+Redis 컨테이너로 Upstash 호환 환경 구성 후 실측:

| 호출 | 시간 | size | 비고 |
|------|------|------|------|
| 1st (cold) | 587ms | 44 bytes | YouTube 호출 |
| 2nd (warm) | **10.7ms** | 44 bytes | 캐시 hit, 응답 diff 0 |

Redis 카운터 `quota:2026-05-14` = 100 (1차 호출만 쿼터 소모) — 2차 호출은 카운터 증가 없음. 로컬 `.env.local` 에 Upstash 미설정 시 `getRedis()` null → graceful degrade (의도된 동작).

#### [PASS] #11 일일 쿼터 한도에 근접하면 사용자에게 graceful 메시지로 알린다

로컬 SRH 환경에서 `quota:today=9999` 강제 세팅 후 신규 키워드 검색:

```
HTTP=403 time=0.010499s
{"error":"QUOTA_EXCEEDED","message":"오늘의 YouTube API 할당량을 모두 사용했습니다. 자정(태평양 시간) 이후 다시 시도해주세요."}
```

- 10.5ms 응답 (사전 체크가 YouTube 호출 전 차단)
- 카운터 9999 유지 (YouTube 미호출 확증)
- UI 측 `src/app/page.tsx:245` 에서 HTTP 403 → "YouTube API 할당량을 초과했습니다. 내일 다시 시도해주세요." 표시

#### [PASS] #12 모바일·데스크탑 양쪽에서 반응형으로 동작한다

이전 2차 평가의 PARTIAL(모바일 시뮬레이션 미실시) 해소. Playwright + 시스템 Chrome 으로 4개 뷰포트 폭에서 헤더 측정:

| width | header overflow | 탐색 width | 큐레이션 width | 즐겨찾기 width |
|-------|-----------------|------------|----------------|----------------|
| 375px (iPhone SE) | **false** | 30px (icon-only) | 30px (icon-only) | 30px (icon-only) |
| 414px (iPhone) | **false** | 30px | 30px | 30px |
| 768px (tablet) | false | 68px (icon+label) | 92px | 92px |
| 1280px (desktop) | false | 68px | 92px | 92px |

`hidden sm:inline` 으로 < 640px 에서 라벨 자동 축소, SearchIcon 신규 추가 + 각 링크에 aria-label 으로 접근성 보강. 가로 overflow 0건.

video-grid 도 `grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4` (`video-grid.tsx:29`) 로 적절히 반응형.

---

### 컴플라이언스·보안

#### [PASS] #13 Privacy / Terms 페이지가 노출되고 YouTube API Services 요건을 충족한다

- `/privacy` HTTP 200, 30,731 bytes — "개인정보", "YouTube", "보관 기간", "쿠키", "연락처", "문의" 키워드 포함
- `/terms` HTTP 200, 34,726 bytes — "이용약관", "YouTube", "개인정보", "문의" 포함

#### [PASS] #14 90일 지난 데이터는 cron으로 자동 삭제된다

전 문서·코드 일관성 확보:
- `src/lib/cron/collector.ts:35` `RETENTION_DAYS = 90`
- `collector.ts:196-204` `prisma.video.deleteMany({where: {lastFetchedAt: {lt: cutoffDate}}})`
- `collector.ts:169` cleanup은 `/api/cron/collect` 내부에서 자동 호출
- `src/app/privacy/page.tsx:62` "수집 시점 기준 90일 (이후 자동 삭제)"
- `PLAN.md:34, 46, 74` 세 곳 모두 90일로 통일 (2차 평가 시 발견된 본문 내 30일 잔존 모두 정정됨)

Privacy 페이지의 line 58("서비스 로그 30일"), line 155("변경 공지 30일")는 영상 데이터와 무관한 별개 정책이라 정상.

#### [PASS] #15 Supabase public 스키마 테이블에 RLS가 켜져 PostgREST 무단 접근이 차단된다

마이그레이션 `prisma/migrations/20260514095654_enable_rls_on_public_tables/migration.sql` 적용, 로컬 DB 직접 쿼리:

```
Channel=true
Video=true
_prisma_migrations=false  (Prisma 내부 메타테이블 — 사용자 데이터 아님)
```

`Channel`/`Video` RLS 활성·정책 0개 → PostgREST anon/authenticated 차단. Prisma 는 `postgres`(BYPASSRLS) 롤로 정상 접근(로컬 DB 쿼리·검색 API 모두 동작 확인).

---

## 2. 판정 집계

| 항목 | 판정 | 1차 | 2차 | 3차 |
|------|------|-----|-----|-----|
| README 셋업 | PASS | FAIL | PASS | **PASS** |
| #1 outlier 점수 그리드 | PASS | PASS | PASS | **PASS** |
| #2 필터(카테고리/기간/임계값) | PASS | PARTIAL | PARTIAL | **PASS** |
| #3 배지/등급 시각 구분 | PASS | PASS | PASS | **PASS** |
| #4 카드 클릭 모달 | PASS | PASS | PASS | **PASS (실측)** |
| #5 YouTube 원본 링크 | PASS | PASS | PASS | **PASS (실측)** |
| #6 03:00 KST cron | PASS | PASS | PASS | **PASS** |
| #7 /curated | PASS | PASS | PASS | **PASS** |
| #8 ♥ 즐겨찾기 토글 | PASS | PARTIAL | PARTIAL | **PASS (실측)** |
| #9 /favorites localStorage | PASS | PASS | PASS | **PASS (실측)** |
| #10 Redis 캐시 hit | PASS | PARTIAL | PASS | **PASS (재실증)** |
| #11 쿼터 graceful 메시지 | PASS | FAIL | PASS | **PASS (재실증)** |
| #12 모바일 반응형 | PASS | PARTIAL | PARTIAL | **PASS (실측)** |
| #13 Privacy / Terms | PASS | PASS | PASS | **PASS** |
| #14 90일 자동 삭제 | PASS | FAIL | PASS | **PASS** |
| #15 RLS PostgREST 차단 | PASS | PASS | PASS | **PASS** |

- PASS 16 / PARTIAL 0 / FAIL 0
- 평가 회차 진척: 1차 9P/4Pt/3F → 2차 13P/3Pt/0F → 3차 **16P/0Pt/0F**

---

VERDICT: SHIP IT
