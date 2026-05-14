# REVIEW.md — QA Evaluation of OutlierScope (2차)

평가 일자: 2026-05-14
평가자 환경: macOS, 로컬 Docker Postgres + 로컬 SRH(serverless-redis-http)+Redis로 Upstash 호환 캐시 임시 셋업 → 평가 종료 후 환경 원복.
평가 방식: README의 명령 그대로 실행 → API/페이지 HTTP 호출(curl) → 로컬 DB/Redis 직접 검사 → 소스 코드 정적 검증.

## 0. 셋업 — README 추적

`README.md` 의 절차대로:

1. Docker Desktop이 실행 중이어야 함 (이미 가동 — `outlierscope-postgres` healthy)
2. `npm install` (node_modules 존재 → 스킵)
3. `npm run db:up` → Postgres 컨테이너 시작 OK
4. `.env.local` 존재 (`YOUTUBE_API_KEY` 채워져 있음 — 신입 QA는 Google Cloud Console에서 발급 필요. 이건 외부 제약, 문서로는 충분)
5. `npm run dev` → `Ready in 895ms` 정상 기동

이전 평가의 README boilerplate 문제 해소. **PASS**.

---

## 1. 체크리스트 항목별 판정

### 핵심 기능 (MVP)

#### [PASS] #1 키워드 검색이 outlier 점수가 매겨진 영상 그리드를 반환한다

`GET /api/videos/search?q=음식` → 45개 영상, `outlierScore=100.9`, `outlierBadge="MEGA"`, `engagementGrade="C"`, `engagementRate=1.05` 포함. 실데이터 정상.

#### [PARTIAL] #2 카테고리·기간·outlier 임계값 필터가 동작한다

- **카테고리**: `?category=10` 호출 시 응답의 모든 categoryId가 `10` — 서버 단에서 필터 OK
- **기간**: `?period=7d` 호출 시 결과 날짜 범위 `2026-05-08 ~ 2026-05-14` (오늘 기준 7일) — OK
- **outlier 임계값**: `?minScore=999` 호출 시 여전히 45개 영상 반환, 첫 영상 `outlierScore=100.9`. **서버 라우트가 minScore를 무시함**. `src/app/api/videos/search/route.ts:24` 의 `minScore: 0` 하드코딩 미해결.

`src/app/page.tsx:88-145` 의 `applyClientFilters` 가 fetch 이후 클라이언트에서 다시 minScore/sort/duration 을 거른다. **결과적으로 사용자 화면에서는 필터가 동작하지만**, 서버는 매번 더 큰 결과셋을 받아 YouTube 쿼터/대역폭을 낭비하고, pageToken 페이지네이션 깊이가 늘어날수록 누락 위험 있음. 이전 1차 평가에서 지적된 동일 이슈가 그대로 남아 있음.

#### [PASS] #3 outlier 배지(MEGA/HIGH/GOOD/AVG)와 engagement 등급(S/A+/A/B/C)이 카드에 시각적으로 구분된다

`src/components/video/outlier-badge.tsx`, `engagement-badge.tsx` 존재, API 응답에 등급 값 포함, 카드·모달에서 모두 렌더.

#### [PASS] #4 영상 카드 클릭 시 상세 모달이 열린다

- `src/components/video/video-card.tsx:33` `onClick={() => onClick(video)}`
- `src/app/page.tsx:197` `useState<Video|null>(null)` selectedVideo 상태
- `src/app/page.tsx:497` `onVideoClick={setSelectedVideo}`
- `src/app/page.tsx:539` `<VideoDetailModal ... />`
- 모달 내부에 title, channel, duration, outlierBadge, engagementBadge, publishedAt, tags, 점수 시각화 모두 렌더(`video-detail-modal.tsx:36~155`)

실제 브라우저 클릭 자동화 없이 코드 추적으로만 검증.

#### [PASS] #5 YouTube 원본 링크로 이동한다

`video-detail-modal.tsx:79` `href={`https://www.youtube.com/watch?v=${video.id}`}` 확인.

---

### 큐레이션 자동화

#### [PASS] #6 매일 03:00 KST에 cron이 큐레이션 풀을 갱신한다

`vercel.json` cron 설정 `"schedule": "0 18 * * *"` → UTC 18:00 = KST 03:00. path `/api/cron/collect` 일치.

#### [PASS] #7 /curated에서 검색 없이 큐레이션된 영상을 본다

- 페이지: HTTP 200
- API `/api/videos/curated`: seed 데이터 17개 반환

---

### 즐겨찾기

#### [PARTIAL] #8 영상에 ★을 눌러 즐겨찾기에 추가·해제한다

`use-favorites.ts` 의 `toggleFavorite`, `video-card.tsx:23-28` 의 onClick 핸들러 정상. 그러나 **PLAN에 "★(별)"로 기재됐는데 실제 UI 아이콘은 ♥(하트)** (`video-card.tsx:73,120` `<HeartIcon filled={favorited} />`). 1차 평가의 동일 이슈가 그대로 남아 있음. 동작은 정상이나 문서/구현 표기 불일치.

#### [PASS] #9 /favorites에서 저장한 영상을 본다 (localStorage 영속)

`/favorites` HTTP 200. `src/hooks/use-favorites.ts:14-31` readStorage/writeStorage 로 localStorage 직접 read/write, cross-tab `storage` 이벤트 sync 포함, SSR-safe (`hydrated` 플래그).

---

### 성능·운영

#### [PASS] #10 동일 검색어는 Redis 캐시에서 응답해 YouTube API 쿼터를 소모하지 않는다

본 평가에서 로컬 SRH(serverless-redis-http) + Redis 컨테이너를 띄워 Upstash 호환 캐시를 일시 구성하고 실증:

| 호출 | 시간 | 응답 크기 | 비고 |
|------|------|-----------|------|
| 1차 (cold) | 1227ms | 126,741 bytes | YouTube 실호출 + 스코어링 |
| 2차 (warm) | **19ms** | 126,741 bytes | 캐시 hit (diff 0) |
| 3차 (warm) | 222ms | 126,741 bytes | 캐시 hit |

추가 검증:
- Redis 키 `search:v2:이성경위:all:365d:KR` 1시간 TTL로 저장 확인
- 카운터 `quota:2026-05-14` = 102 → 1차 호출만 쿼터 소모, 2·3차는 0 추가 (예상대로)

로컬 `.env.local` 에서 Upstash 비어 있을 땐 `getRedis()` null → withCache 무동작(graceful degrade). 1차 평가에서 캐시가 비일관적으로 보였던 건 Upstash 변수 비어 있어 캐시가 아예 꺼져 있던 상태에서 Next.js dev 의 모듈 컴파일 캐시 등에 의한 가짜 신호였음. 본 평가에서 Upstash 가 살아있는 조건을 직접 만들어 100배 차이의 명확한 캐시 hit 패턴 확인.

#### [PASS] #11 일일 쿼터 한도에 근접하면 사용자에게 graceful 메시지로 알린다

본 평가에서 로컬 Upstash 환경 하에 quota:today=9999 강제 세팅 후 신규 키워드 검색 호출:

```
HTTP=403 time=0.012652s
{"error":"QUOTA_EXCEEDED","message":"오늘의 YouTube API 할당량을 모두 사용했습니다. 자정(태평양 시간) 이후 다시 시도해주세요."}
```

- 12ms 만에 응답 (사전 체크가 YouTube 호출 전에 차단)
- 카운터 9999 유지 (YouTube 미호출 확증)
- UI 측은 `src/app/page.tsx:245` 에서 HTTP 403 분기 — "YouTube API 할당량을 초과했습니다. 내일 다시 시도해주세요." 메시지 표시

서버 응답의 한국어 메시지("자정 태평양 시간")와 UI의 한국어 메시지("내일 다시 시도")가 살짝 다르지만 둘 다 graceful — 의미상 동일.

코드 경로:
- `src/lib/youtube/client.ts:13-22` 신규 `QuotaExceededError` (status=403, isQuotaErrorBody 로 reason 파싱)
- `src/lib/youtube/service.ts:42-47` 사전 체크 (`getRemainingQuota() < SEARCH_QUOTA_COST(=102)`)
- `src/app/api/videos/search/route.ts:48-56` 분기 catch → 403 구조화 본문

이전 1차 평가의 FAIL #11 해소.

#### [PARTIAL] #12 모바일·데스크탑 양쪽에서 반응형으로 동작한다

- viewport meta 정상: `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5"/>`
- Tailwind responsive prefix 사용 21회 (대부분 `sm:`, `md:` 1회)
- **모바일 햄버거 메뉴 컴포넌트 발견 안 됨** — `src/components/layout/` 에 Sheet/MobileMenu/`md:hidden`/`lg:hidden` 없음. 작은 뷰포트에서 네비게이션이 어떻게 처리되는지 미확인
- 실제 모바일 뷰포트 시뮬레이션은 CLI 환경에서 불가 — 정적 지표만 PASS, 실증 미달

---

### 컴플라이언스·보안

#### [PASS] #13 Privacy / Terms 페이지가 노출되고 YouTube API Services 요건을 충족한다

- `/privacy` HTTP 200, 30,215 bytes — "개인정보", "YouTube", "보관 기간", "쿠키", "연락처", "문의" 키워드 확인
- `/terms` HTTP 200, 34,210 bytes — "이용약관", "YouTube", "개인정보", "문의" 확인
- (법적 충족성 판단은 본 QA 범위 밖)

#### [PASS] #14 90일 지난 데이터는 cron으로 자동 삭제된다

- `src/lib/cron/collector.ts:35` `RETENTION_DAYS = 90`
- `collector.ts:196` cutoff = now − 90×86400000
- `collector.ts:199-204` `prisma.video.deleteMany({where: {lastFetchedAt: {lt: cutoffDate}}})`
- `collector.ts:169` cleanup은 `/api/cron/collect` 내부에서 자동 호출됨
- `src/app/privacy/page.tsx:62` "수집 시점 기준 90일 (이후 자동 삭제)" — 명시된 정책과 코드 일치

체크리스트 항목 자체는 PASS. **다만 PLAN.md 다른 두 줄에 30일이 남아 있는 내부 모순 발견** — 본 평가 범위 밖이지만 별도 섹션에 기록.

#### [PASS] #15 Supabase public 스키마 테이블에 RLS가 켜져 PostgREST 무단 접근이 차단된다

마이그레이션 `prisma/migrations/20260514095654_enable_rls_on_public_tables/migration.sql` 적용, 로컬 DB 확인:

```
Channel=true
Video=true
_prisma_migrations=false  (Prisma 내부 — 사용자 데이터 아님, 무관)
```

`Channel`/`Video` RLS 활성·정책 0개 → PostgREST anon/authenticated 차단. Prisma 는 `postgres`(BYPASSRLS) 롤로 정상 접근. 프로덕션 PostgREST 차단의 실증 테스트는 본 평가에서 별도 수행하지 않음 (1차 평가 시 프로덕션 환경에서 확인됨).

---

## 2. PLAN.md 자체의 문서 일관성 (체크리스트 외 발견)

체크리스트 #14 는 PASS 지만, PLAN.md 본문에 retention period 가 90/30 으로 모순 표기됨:

- `PLAN.md:34` (내부 API 섹션): `POST /api/cron/cleanup — 30일 지난 데이터 삭제 (컴플라이언스)`
- `PLAN.md:46` (기술 스택 섹션 Compliance): `YouTube API Services 약관 — 30일 자동 삭제, ...`
- `PLAN.md:74` (체크리스트): `90일 지난 데이터는 cron으로 자동 삭제된다`

체크리스트만 90으로 고치고 나머지 두 줄은 미수정. 신입 QA가 PLAN 을 위에서 아래로 읽으면 30 → 30 → 90 으로 혼란. 별도 문서 수정 필요.

또한 `#8`/(★ vs ♥) 의 PLAN 표기 불일치도 미해결.

---

## 3. 판정 집계

| 항목 | 판정 |
|------|------|
| README 셋업 | PASS |
| #1 outlier 점수 그리드 | PASS |
| #2 카테고리/기간/임계값 필터 | PARTIAL |
| #3 배지/등급 시각 구분 | PASS |
| #4 카드 클릭 모달 | PASS |
| #5 YouTube 원본 링크 | PASS |
| #6 03:00 KST cron | PASS |
| #7 /curated | PASS |
| #8 ★ 즐겨찾기 토글 | PARTIAL |
| #9 /favorites localStorage | PASS |
| #10 Redis 캐시 hit | PASS (실증) |
| #11 쿼터 graceful 메시지 | PASS (실증) |
| #12 모바일 반응형 | PARTIAL |
| #13 Privacy / Terms | PASS |
| #14 90일 자동 삭제 | PASS |
| #15 RLS PostgREST 차단 | PASS |

- PASS 13 (README 포함)
- PARTIAL 3 (#2, #8, #12)
- FAIL 0

1차 평가 대비:
- FAIL 3건 → 0건 (README/#11/#14 모두 해소)
- PARTIAL 4건 → 3건 (#10 캐시가 PARTIAL→PASS 로 승격, 나머지 3건은 그대로)

---

## 4. 권고 조치 (우선순위)

PARTIAL 3건 모두 사용자 화면 단에서는 동작하지만 잠재 위험·문서 일관성에 영향:

1. **(PARTIAL #2)** `src/app/api/videos/search/route.ts:24-27` 의 minScore/sort/subRange/duration 하드코딩 해제. URL 파라미터를 그대로 SearchParams 에 매핑해 서버에서도 동일 필터 적용 — 쿼터·대역폭 절약, pageToken 깊이 안정성 확보.
2. **(PARTIAL #12)** 작은 뷰포트 (≤768px) 에서 헤더 네비게이션이 어떻게 노출되는지 실측 후 필요 시 햄버거 메뉴 추가. shadcn/ui 의 `Sheet` 컴포넌트가 이미 import 가능 상태.
3. **(PARTIAL #8)** PLAN.md `#8` 표기를 ♥ 로 정정 OR 아이콘을 ★ 로 변경. 사소하지만 문서 신뢰도.
4. **(PLAN 일관성)** PLAN.md `:34`, `:46` 의 30일 표기를 90일로 정정해 본문 내 retention 정의 통일.

---

VERDICT: NEEDS_WORK
