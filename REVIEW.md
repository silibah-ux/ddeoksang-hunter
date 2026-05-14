# REVIEW.md — QA Evaluation of OutlierScope

평가 일자: 2026-05-14
평가자 환경: macOS, 로컬 Docker Postgres + `npm run dev` (Next.js 14.2.35)
평가 방식: REST API 호출(curl), 페이지 HTML 응답 확인, 소스 코드 정적 검증, 로컬 DB `pg_tables` 직접 쿼리. UI 클릭 동작은 코드 분석으로 대체(QA가 실제 브라우저를 자동 조작할 수단 없음).

---

## 0. 셋업 단계 — README 불일치 (Pre-flight FAIL)

`README.md`는 `create-next-app` 부트스트랩 그대로다. `npm run dev`만 안내하지만, 실제로는:

1. Docker Desktop이 떠 있어야 함 (시작 시 데몬 없으면 즉시 에러)
2. `npm run db:up && npm run db:reset` 으로 Postgres 컨테이너 + 마이그레이션 + seed 가 먼저 필요

CLAUDE.md에는 이 절차가 정리되어 있지만 README에는 없음. **신입 QA가 README만 따라하면 페이지 로드 시 Prisma 연결 에러로 즉시 막힌다.** docker daemon이 죽어 있던 점도 셋업 마찰을 가중시킴.

→ 셋업 안내 자체로 **FAIL**. 본 평가는 CLAUDE.md 절차로 우회 진행.

---

## 1. 체크리스트 항목별 판정

### 핵심 기능 (MVP)

#### [PASS] #1 키워드 검색이 outlier 점수가 매겨진 영상 그리드를 반환한다

`GET /api/videos/search?q=음식&period=30d` 호출 시 응답에 `outlierScore`(28.9, 25.9 등), `outlierBadge`("GOOD"), `engagementGrade`("C"), `engagementRate` 모두 포함. 홈 페이지 HTML에도 "outlier", "engagement" 키워드 노출. 실데이터 기반 동작 확인.

#### [PARTIAL] #2 카테고리·기간·outlier 임계값 필터가 동작한다

**서버 측 API는 minScore / sort / duration / subRange를 받지 않는다.** `src/app/api/videos/search/route.ts:24-27` 에서 다음 4개 파라미터가 하드코딩됨:

```
sort: "outlier",
minScore: 0,
subRange: "any",
duration: "any",
```

실증:
- `?q=음식&minScore=999` → outlierScore 28.9 짜리 영상 포함 45개 반환 (필터 무시)
- `?q=음식&sort=newest` → 2025-07-03, 2024-08-16, 2025-10-06 순서 (날짜 정렬 무시)

다만 `src/app/page.tsx:88-145` 의 `applyClientFilters` 가 fetch 이후 클라이언트에서 minScore/duration/sort 필터를 다시 적용한다. **결과적으로 사용자 화면에서는 필터가 작동하지만**, 서버는 매번 더 큰 결과셋을 받아 YouTube 쿼터를 낭비하고, pageToken 기반 페이지네이션에서 깊은 페이지의 매칭이 누락될 위험이 있음.

카테고리/기간 필터는 서버에서 실제로 동작함(`category=10` 호출 시 모든 결과 categoryId=10, `period=7d` 호출 시 최근 7일 내 결과만).

#### [PASS] #3 outlier 배지(MEGA/HIGH/GOOD/AVG)와 engagement 등급(S/A+/A/B/C)이 카드에 시각적으로 구분된다

`src/components/video/outlier-badge.tsx`, `engagement-badge.tsx` 존재. 카드(`video-card.tsx`)와 모달 양쪽에서 사용. 응답 데이터에 등급 값이 들어 있고 React 컴포넌트가 분기 렌더하도록 작성됨.

#### [PASS] #4 영상 카드 클릭 시 상세 모달이 열린다

`video-card.tsx:33` 에 `onClick={() => onClick(video)}`, 부모(`page.tsx`, `favorites/page.tsx`, `curated/page.tsx`) 각각이 `VideoDetailModal` 을 렌더링하며 선택된 비디오 상태를 관리한다. 모달은 제목, 채널, 썸네일, duration, outlier/engagement 배지, publishedAt, 태그, 설명, outlier 점수 시각화(progress bar) 모두 표시(`video-detail-modal.tsx:36~155`). 정적 검증 한정 — 실제 브라우저 클릭 시 모달이 화면에 표시되는지는 미확인.

#### [PASS] #5 YouTube 원본 링크로 이동한다

`video-detail-modal.tsx:79` 에 `href={`https://www.youtube.com/watch?v=${video.id}`}` 확인. 비디오 ID 기반 정상 링크 구성.

---

### 큐레이션 자동화

#### [PASS] #6 매일 03:00 KST에 cron이 큐레이션 풀을 갱신한다

`vercel.json` 의 cron 설정 `"schedule": "0 18 * * *"` — UTC 18:00 = KST 03:00. path는 `/api/cron/collect` 로 일치. 라우트도 존재하고 CRON_SECRET 인증 분기 있음.

#### [PASS] #7 /curated에서 검색 없이 큐레이션된 영상을 본다

`GET /curated` → HTTP 200. `GET /api/videos/curated` → seed 데이터 17개 영상 반환 확인.

---

### 즐겨찾기

#### [PARTIAL] #8 영상에 ★을 눌러 즐겨찾기에 추가·해제한다

`use-favorites.ts` 의 `toggleFavorite` 로직, `video-card.tsx:65-73` 의 onClick 핸들러, aria-label("즐겨찾기 추가/해제") 모두 정상. **다만 PLAN에 "★(별)"로 기재됐으나 실제 UI는 ♥(하트) 아이콘**(`<HeartIcon filled={favorited} />`, `video-card.tsx:73`). 동작은 동일하지만 문서/구현 불일치. 또한 실제 브라우저 클릭 토글은 코드 검증으로만 확인.

#### [PASS] #9 /favorites에서 저장한 영상을 본다 (localStorage 영속)

`/favorites` HTTP 200. `use-favorites.ts:14-31` 의 `readStorage`/`writeStorage` 로 localStorage 직접 read/write. cross-tab `storage` 이벤트 동기화 포함. SSR hydration 안전(`hydrated` 플래그).

---

### 성능·운영

#### [PARTIAL] #10 동일 검색어는 Redis 캐시에서 응답해 YouTube API 쿼터를 소모하지 않는다

캐시 로직 자체는 존재(`src/lib/redis.ts:19-49` `withCache`). 일부 쿼리는 깨끗하게 캐시 hit:
- `q=음식` (key 음식/all/all/KR): 1285ms → 5ms → 3ms → 4ms ✓

그러나 다른 쿼리는 4회 연속 호출에도 cache hit 패턴이 안 나옴:
- `q=이성경위&period=365d` (응답 122KB): 1025ms → 939ms → 1005ms → 533ms — 모두 YouTube 호출 수준 지연

`redis.ts:32` 의 `await r.get<T>(key)` 또는 `r.set` 둘 중 어딘가에서 큰 응답(BigInt 직렬화 포함 가능성, Upstash REST 페이로드 한계 등) 에 대해 silent failure 가 일어나는 것으로 의심됨. `redis.ts:33` 와 `redis.ts:43` 둘 다 catch 블록이 에러를 삼키므로 로그도 안 남음. **신뢰할 수 있는 캐시라 보기 어려움.**

#### [FAIL] #11 일일 쿼터 한도에 근접하면 사용자에게 graceful 메시지로 알린다

`getRemainingQuota()` 가 `src/lib/redis.ts:66` 에 정의되어 있지만 **전체 소스에서 호출되는 곳이 0건** (`grep -rn "getRemainingQuota" src/` 결과: 정의 1줄). 즉 한도에 근접해도 사전 차단 로직 없음. 한도 초과 시 YouTube가 403을 주면 `client.ts:31-43` 에서 BACKUP 키로 fallback, 둘 다 실패하면 `route.ts:46` 에서 generic `{ error: "Failed to search videos" }` HTTP 500 반환. 사용자에게는 "쿼터 한도" 라는 컨텍스트 없는 일반 에러로 노출됨. 인프라(트래킹)는 있으나 **PLAN이 약속한 "graceful 메시지" 는 구현되지 않음.**

#### [PARTIAL] #12 모바일·데스크탑 양쪽에서 반응형으로 동작한다

viewport meta 태그 정상(`<meta name="viewport" content="width=device-width, initial-scale=1, ...">`). Tailwind 반응형 prefix(`md:`, `lg:`, `sm:`) 18회 사용. **그러나 본 평가는 실제 디바이스/뷰포트 시뮬레이션 없이 정적 검증 한정.** 모바일 햄버거 메뉴 컴포넌트는 발견되지 않음 — 작은 뷰포트에서 네비게이션이 어떻게 노출되는지 미확인.

---

### 컴플라이언스·보안

#### [PASS] #13 Privacy / Terms 페이지가 노출되고 YouTube API Services 요건을 충족한다

`/privacy` (30KB), `/terms` (34KB) 모두 HTTP 200. Privacy 페이지 키워드: "개인정보", "YouTube", "보관 기간", "쿠키", "연락처", "문의" 다 포함. Terms 키워드: "이용약관", "YouTube", "개인정보", "문의" 포함. (요건 충족 여부의 법무 판단은 본 QA 범위 밖.)

#### [FAIL] #14 30일 지난 데이터는 cron으로 자동 삭제된다

자동 삭제 동작 자체는 작동(`/api/cron/collect` 내부에서 `cleanupOldData()` 호출, `collector.ts:169`). **그러나 보존 기간 불일치:**

- `src/lib/cron/collector.ts:35` → `export const RETENTION_DAYS = 90;`
- `src/app/privacy/page.tsx:62` → "수집 시점 기준 90일 (이후 자동 삭제)"
- `PLAN.md` → "30일 지난 데이터는 cron으로 자동 삭제된다"

코드와 Privacy 페이지는 90일로 일치하지만 PLAN이 30일로 잘못 적힘. PLAN을 90일로 수정하거나, 또는 정책을 30일로 단축해야 함. 현재 상태로는 **PLAN 의 "완성의 정의" 가 실제 시스템 동작과 어긋난다.** (또한 vercel.json 에 `cleanup` cron 이 별도로 등록되지 않은 점도 확인 — collect 내부에서 동반 실행되는 구조이며 정상.)

#### [PASS] #15 Supabase public 스키마 테이블에 RLS가 켜져 PostgREST 무단 접근이 차단된다

마이그레이션 `20260514095654_enable_rls_on_public_tables/migration.sql` 적용됨. 로컬 DB 쿼리:

```
 tablename | rowsecurity
-----------+-------------
 Channel   | t
 Video     | t
```

`Channel`, `Video` 두 사용자 테이블 RLS 활성, 정책 없음 → PostgREST `anon`/`authenticated` 롤은 SELECT/INSERT 모두 차단. Prisma는 `postgres`(BYPASSRLS) 롤로 붙어 영향 없음 — 실제 `prisma.video.count()` 가 정상 응답하는 것으로 reads-after-RLS 확인. (PostgREST 차단의 실증 테스트는 프로덕션 Supabase 환경에서만 가능 — 로컬 Docker Postgres 에는 PostgREST 가 없음.)

---

## 2. 판정 집계

| 항목 | 판정 |
|------|------|
| README 셋업 안내 | FAIL |
| #1 검색 결과 outlier 점수 | PASS |
| #2 필터(카테고리/기간/임계값) | PARTIAL |
| #3 outlier/engagement 배지 | PASS |
| #4 카드 클릭 모달 | PASS |
| #5 YouTube 원본 링크 | PASS |
| #6 03:00 KST cron 스케줄 | PASS |
| #7 /curated 노출 | PASS |
| #8 즐겨찾기 토글 | PARTIAL |
| #9 /favorites localStorage 영속 | PASS |
| #10 Redis 캐시 hit | PARTIAL |
| #11 쿼터 graceful 메시지 | FAIL |
| #12 모바일 반응형 | PARTIAL |
| #13 Privacy / Terms | PASS |
| #14 30일 자동 삭제 | FAIL |
| #15 RLS PostgREST 차단 | PASS |

- PASS 9, PARTIAL 4, FAIL 3 (README 포함)

---

## 3. 권고 조치 (우선순위 순)

1. **(FAIL #11)** `src/app/api/videos/search/route.ts:46` 에서 YouTubeAPIError 발생 시 `getRemainingQuota()` 를 확인해 quota 관련 에러면 사용자 친화 메시지(`{ error: "QUOTA_EXCEEDED", message: "오늘의 검색 한도에 도달했습니다. 자정(UTC) 이후 다시 시도해주세요." }`)로 응답. 클라이언트에서 이를 분기해 토스트/배너 노출.
2. **(FAIL #14)** PLAN.md 의 "30일" 을 "90일" 로 수정하거나, `RETENTION_DAYS` 를 30으로 단축하고 Privacy page line 62 도 함께 갱신. **세 곳을 한 번에 일치시켜야 함.**
3. **(FAIL README)** README.md 를 실제 셋업 절차(`npm run db:up && npm run db:reset && npm run dev` + Docker Desktop 필요)로 재작성.
4. **(PARTIAL #2)** `route.ts:24-27` 하드코딩을 풀어 URL 파라미터 그대로 SearchParams 에 매핑. 그러면 클라이언트 재필터의 의존을 줄일 수 있음.
5. **(PARTIAL #10)** `redis.ts:33,43` 의 catch 블록에 `console.warn` 이라도 추가해 silent failure 가시화. 추가로 `r.get` 의 큰 페이로드(>1MB)에 대한 동작 검증 필요.
6. **(PARTIAL #8)** PLAN 의 ★ 표기를 ♥ 로 정정(또는 아이콘을 별로 변경).
7. **(PARTIAL #12)** 모바일 뷰포트 실제 검증 필요. 헤더에 햄버거 메뉴가 없는데 작은 화면에서 네비게이션이 어떻게 노출되는지 확인.

---

VERDICT: NEEDS_WORK
