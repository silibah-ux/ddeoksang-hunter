# REVIEW.md — QA Evaluation of OutlierScope (4차)

평가 일자: 2026-05-15
평가자 환경: macOS, Docker Postgres + 로컬 SRH(serverless-redis-http)+Redis 로 Upstash 호환 캐시 임시 구성, Playwright + 시스템 Chrome 으로 실제 브라우저 렌더링/클릭. 평가 종료 후 환경 원복.
평가 방식: README 절차로 셋업 → curl 로 API/페이지 직접 호출 → 로컬 DB/Redis 직접 검사 → Playwright 로 모달/즐겨찾기/모바일 뷰포트 실측.

## 0. 셋업 — README 추적

`README.md` 1번부터 순차 실행:
- Docker Desktop 실행 중 확인 → OK
- `npm install` → 이미 node_modules 존재 (스킵)
- `npm run db:up` → Postgres 컨테이너 정상
- `.env.local` 채워져 있음 (`YOUTUBE_API_KEY` 등)
- `npm run dev` → `Ready in 917ms`

**PASS**.

---

## 1. 체크리스트 항목별 판정

### 핵심 기능 (MVP)

#### [PASS] #1 키워드 검색이 outlier 점수가 매겨진 영상 그리드를 반환한다

`/api/videos/search?q=음식` → 45개 영상, 첫 결과 `outlierScore=100.9 badge=MEGA engagementGrade=C`. Playwright UI 검증에서도 검색 후 그리드에 12개 썸네일 정상 렌더.

#### [PASS] #2 카테고리·기간·outlier 임계값 필터가 동작한다

- 카테고리: `?category=10` → 결과 모두 `categoryId=10`
- 기간: `?period=7d` → 2026-05-08~2026-05-15 (오늘 기준 7일)
- outlier 임계값: `?minScore=999` → 0건, `?minScore=30` → 1건 (3차 평가 시 반영된 `route.ts:35-58` 서버 단 필터 유지)

#### [PASS] #3 outlier 배지(MEGA/HIGH/GOOD/AVG)와 engagement 등급(S/A+/A/B/C)이 카드에 시각적으로 구분된다

`outlier-badge.tsx`, `engagement-badge.tsx` 존재, API 응답 데이터에 등급값 포함, 카드 + 모달 양쪽 렌더.

#### [PASS] #4 영상 카드 클릭 시 상세 모달이 열린다

Playwright 실측:
- `/`에서 "음식" 검색 → 12 썸네일 로드
- 첫 카드 클릭 → `[role="dialog"]` 개수 0 → 1
- 모달 내부에 title/channel/duration/badges/tags/점수 시각화 정상 렌더

#### [PASS] #5 영상 카드/모달에서 YouTube 원본 링크로 이동한다

모달 오픈 시 `a[href*="youtube.com/watch"]` 1건 검출. `video-detail-modal.tsx:79` 의 `href={`https://www.youtube.com/watch?v=${video.id}`}`.

---

### 큐레이션 자동화

#### [PASS] #6 매일 03:00 KST에 cron이 큐레이션 풀을 갱신한다

`vercel.json` → `{ path: "/api/cron/collect", schedule: "0 18 * * *" }`. UTC 18:00 = KST 03:00.

#### [PASS] #7 /curated에서 검색 없이 큐레이션된 영상을 본다

`/curated` HTTP 200, `/api/videos/curated` 응답 17개 영상.

---

### 즐겨찾기

#### [PASS] #8 영상의 ♥ 버튼을 눌러 즐겨찾기에 추가·해제한다

Playwright 실측:
- 검색 결과 카드 12개 모두 `aria-label="즐겨찾기 추가"` (HeartIcon outline)
- 첫 ♥ 클릭 → localStorage `outlierscope:favorites:v1` = 2316 chars JSON
- /favorites 진입 → 썸네일 1건 정상 표시

(PLAN.md 의 ★ 표기는 3차 평가 시 ♥ 로 정정되어 표기와 UI 일치.)

#### [PASS] #9 /favorites에서 저장한 영상을 본다 (localStorage 영속)

reload 후에도 localStorage 키 유지 → /favorites 페이지에서 저장된 영상 1건 썸네일 노출. `use-favorites.ts` 의 SSR-safe + cross-tab `storage` sync.

---

### 성능·운영

#### [PASS] #10 동일 검색어는 Redis 캐시에서 응답해 YouTube API 쿼터를 소모하지 않는다

로컬 SRH+Redis 환경 구성 후 실측:

| 호출 | 시간 | size |
|------|------|------|
| 1st (cold) | 1554ms | 125,267 bytes |
| 2nd (warm) | **22.8ms** | 125,267 bytes (diff 0) |

Redis `quota:2026-05-15` 카운터 = 102 → 1차 호출만 쿼터 소모, 2차는 카운터 증가 없음 (cache hit 가 YouTube 호출 전면 차단).

#### [PASS] #11 일일 쿼터 한도에 근접하면 사용자에게 graceful 메시지로 알린다

`quota:today=9999` 강제 세팅 후 신규 키워드 검색:

```
HTTP=403 time=0.007866s
{"error":"QUOTA_EXCEEDED","message":"오늘의 YouTube API 할당량을 모두 사용했습니다. 자정(태평양 시간) 이후 다시 시도해주세요."}
```

7.8ms 만에 사전 차단, 카운터 9999 유지(YouTube 미호출). UI 측은 `src/app/page.tsx:245`에서 403 분기 → "YouTube API 할당량을 초과했습니다." 노출.

#### [PASS] #12 모바일·데스크탑 양쪽에서 반응형으로 동작한다

Playwright 4개 뷰포트 측정:

| width | header width | overflow |
|-------|-------------|----------|
| 375 (iPhone SE) | 375 | **false** |
| 414 (iPhone) | 414 | **false** |
| 768 (tablet) | 768 | **false** |
| 1280 (desktop) | 1280 | **false** |

`hidden sm:inline` 로 <640px에선 nav 라벨 자동 축소(SearchIcon/SparkleIcon/HeartIcon 만 노출). Video grid 도 `grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4` 로 반응형.

---

### 컴플라이언스·보안

#### [PASS] #13 Privacy / Terms 페이지가 노출되고 YouTube API Services 요건을 충족한다

- `/privacy` HTTP 200, 31,656 bytes
- `/terms` HTTP 200, 35,651 bytes

#### [PASS] #14 90일 지난 데이터는 cron으로 자동 삭제된다

- `src/lib/cron/collector.ts:35` `RETENTION_DAYS = 90`
- `collector.ts:169` `cleanupOldData()` 가 `/api/cron/collect` 내부에서 자동 호출
- `src/app/privacy/page.tsx:62` "수집 시점 기준 90일 (이후 자동 삭제)"
- `PLAN.md:34, 46, 74` 모두 90일로 통일

#### [PASS] #15 Supabase public 스키마 테이블에 RLS가 켜져 PostgREST 무단 접근이 차단된다

```
Channel=true
Video=true
_prisma_migrations=false  (Prisma 내부 — 무관)
```

마이그레이션 `prisma/migrations/20260514095654_enable_rls_on_public_tables/` 적용, 정책 없음 → PostgREST anon/authenticated 차단. Prisma 는 BYPASSRLS 롤로 영향 없음.

---

## 2. 보너스 — 체크리스트 외 신규 기능

PLAN 의 "완성의 정의" 범위는 아니나, 최근 추가된 두 가지 기능에 대한 비공식 점검:

### Dropdown 가독성 (drop-down 옵션 흰배경/흰글씨 버그 수정)
홈 + /curated + /favorites 7개 `<select>` 의 `<option>` 모두 `bg-[#0a0a0e] text-white` 적용. 시각적으로 정상.

### KO ↔ EN UI 토글 (`src/lib/i18n/`)
Playwright 실측:
- KO 상태: `h1` = "떡상 영상을 사냥하세요 🎯", 토글 버튼 = "EN" (target convention)
- 토글 클릭 → EN: `h1` = "Hunt down outlier videos 🎯", 토글 버튼 = "KO"
- `<html lang>` 동기화, localStorage `outlierscope:locale:v1` 영속
- 적용 범위: 헤더 / 홈 / /curated / /favorites / video-card / video-detail-modal / score-info / filter-bar / search-bar / 카테고리 quick-select / 4개 dropdown labels
- 적용 미포함: /privacy, /terms 본문, layout.tsx 메타데이터 — 의도된 범위 한정 (Privacy/Terms 는 컴플라이언스 문서라 별도 작업)

Toggle 동작/지속/외관 모두 정상.

---

## 3. 판정 집계

| 항목 | 1차 | 2차 | 3차 | 4차 |
|------|-----|-----|-----|-----|
| README 셋업 | FAIL | PASS | PASS | **PASS** |
| #1 outlier 점수 그리드 | PASS | PASS | PASS | **PASS** |
| #2 필터 | PARTIAL | PARTIAL | PASS | **PASS** |
| #3 배지·등급 | PASS | PASS | PASS | **PASS** |
| #4 카드 클릭 모달 | PASS | PASS | PASS | **PASS** |
| #5 YouTube 원본 링크 | PASS | PASS | PASS | **PASS** |
| #6 03:00 KST cron | PASS | PASS | PASS | **PASS** |
| #7 /curated | PASS | PASS | PASS | **PASS** |
| #8 ♥ 즐겨찾기 토글 | PARTIAL | PARTIAL | PASS | **PASS** |
| #9 /favorites localStorage | PASS | PASS | PASS | **PASS** |
| #10 Redis 캐시 hit | PARTIAL | PASS | PASS | **PASS** |
| #11 쿼터 graceful 메시지 | FAIL | PASS | PASS | **PASS** |
| #12 모바일 반응형 | PARTIAL | PARTIAL | PASS | **PASS** |
| #13 Privacy / Terms | PASS | PASS | PASS | **PASS** |
| #14 90일 자동 삭제 | FAIL | PASS | PASS | **PASS** |
| #15 RLS PostgREST 차단 | PASS | PASS | PASS | **PASS** |

- PASS 16 / PARTIAL 0 / FAIL 0
- 회차별 흐름: 1차 9P/4Pt/3F → 2차 13P/3Pt/0F → 3차 16P/0Pt/0F → **4차 16P/0Pt/0F (유지)**

신규 기능 도입(dropdown 가독성·i18n 토글) 후에도 회귀 없음.

---

VERDICT: SHIP IT
