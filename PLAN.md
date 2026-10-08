# PLAN.md — OutlierScope (떡상헌터)

## 1. 한 줄 요약 (Elevator pitch)

YouTube 채널의 평균 조회수 대비 비정상적으로 잘 터진 "떡상" 영상을 자동으로 발굴해 보여주는 도구.

## 2. 핵심 사용자 스토리

1. 나는 콘텐츠 크리에이터로서 키워드로 떡상 영상을 검색하고 싶다. 왜냐하면 어떤 주제가 알고리즘을 타고 있는지 빠르게 파악해 다음 영상 기획에 반영하고 싶기 때문이다.
2. 나는 채널 운영자로서 단순 조회수가 아니라 채널 평균 대비 배수(outlier 점수)로 영상을 정렬해 보고 싶다. 왜냐하면 같은 100만 조회수라도 구독자 1만 채널과 100만 채널의 의미가 다르기 때문이다.
3. 나는 마케터로서 카테고리·기간·outlier 임계값으로 결과를 필터링하고 싶다. 왜냐하면 내 산업군의 최근 트렌드만 좁혀서 보고 싶기 때문이다.
4. 나는 영상 분석가로서 매일 새로 큐레이션된 떡상 풀을 받아보고 싶다. 왜냐하면 검색어를 매번 떠올리지 않고도 "오늘 뜨는 것"을 훑고 싶기 때문이다.
5. 나는 리서처로서 관심 가는 영상을 즐겨찾기에 모아두고 나중에 다시 보고 싶다. 왜냐하면 비교 분석을 위해 후보 풀을 손에서 놓치고 싶지 않기 때문이다.
6. 나는 영상의 outlier 점수가 어떻게 계산됐는지 근거(채널 평균 조회수, engagement rate, 등급)를 함께 보고 싶다. 왜냐하면 점수 자체보다 "왜 이 영상이 떴는가"에 대한 단서가 더 가치 있기 때문이다.
7. 나는 모바일에서 이동 중에도 검색·열람하고 싶다. 왜냐하면 영감이 항상 데스크탑 앞에서 떠오르는 건 아니기 때문이다.
8. 나는 서비스 운영자로서 YouTube API 일일 쿼터(10,000 unit)를 초과하지 않게 캐싱·차단해 주길 원한다. 왜냐하면 인기 검색어가 반복되면 키 1개로 하루를 못 버티기 때문이다.

## 3. 화면 목록과 역할

| 경로 | 역할 |
|------|------|
| `/` | 검색 홈. 키워드 입력 + 필터(카테고리/기간/outlier 임계값)로 YouTube 영상을 가져와 outlier 점수가 매겨진 카드 그리드로 표시 |
| `/curated` | 큐레이션 페이지. cron이 매일 17:30 KST(UTC 08:30)에 미리 수집해둔 떡상 영상 풀. 검색 없이 둘러보는 진입점 |
| `/favorites` | 즐겨찾기. localStorage 기반(무가입), 사용자가 ♥ 찍은 영상 모음 |
| 영상 상세 모달 | 카드 클릭 시 오픈. 풀 메타데이터(태그/설명/공개일/duration), outlier 배지·engagement 등급, YouTube 원본 링크 |
| `/privacy` | 개인정보처리방침. YouTube API Services 컴플라이언스 요건 |
| `/terms` | 서비스 이용약관. 컴플라이언스 요건 |

내부 API (화면이 호출):
- `GET /api/videos/search` — 키워드 검색
- `GET /api/videos/[id]` — 단일 영상 상세
- `GET /api/videos/curated` — 큐레이션 풀 조회
- `POST /api/cron/collect` — 큐레이션 수집 (Vercel Cron 전용)
- `POST /api/cron/cleanup` — 90일 지난 데이터 삭제 (컴플라이언스, 수동 실행용 — 정기 cleanup은 `/api/cron/collect` 내부에서 자동 수행)

## 4. 기술 스택

- **Frontend**: Next.js 14 (App Router) · React Server Components · Tailwind CSS · shadcn/ui (Radix)
- **Backend**: Next.js Route Handlers
- **DB**: PostgreSQL — 로컬은 Docker, 프로덕션은 Supabase 호스팅 (Postgres만 사용, auth/storage/realtime 미사용)
- **ORM**: Prisma
- **Cache & Quota**: Upstash Redis — YouTube API 응답 캐싱 + 일일 쿼터 추적. 미설정 시 graceful degrade
- **External API**: YouTube Data API v3 (search, videos, channels)
- **Scheduler**: Vercel Cron — 매일 17:30 KST(UTC 08:30)에 `/api/cron/collect` 트리거 — YouTube 쿼터 초기화(태평양 시간 자정) 직후라 하루치 쿼터를 온전히 쓴다
- **Deploy**: Vercel (alias: `ddeoksang-hunter.vercel.app`)
- **Compliance**: YouTube API Services 약관 — 90일 자동 삭제, Privacy/Terms 노출, RLS로 PostgREST 차단

## 5. "완성"의 정의 — 체크리스트

검색 → 발견 → 분석 → 보관 사이클이 끊김 없이 동작해야 한다.

**핵심 기능 (MVP)**
- [x] 키워드 검색이 outlier 점수가 매겨진 영상 그리드를 반환한다
- [x] 카테고리·기간·outlier 임계값 필터가 동작한다
- [x] outlier 배지(MEGA/HIGH/GOOD/AVG)와 engagement 등급(S/A+/A/B/C)이 카드에 시각적으로 구분되어 표시된다
- [x] 영상 카드 클릭 시 상세 모달이 열리고 풀 메타데이터를 본다
- [x] 영상 카드/모달에서 YouTube 원본 링크로 이동한다

**큐레이션 자동화**
- [x] 매일 17:30 KST에 cron이 큐레이션 풀을 갱신한다
- [x] `/curated`에서 검색 없이 큐레이션된 영상을 본다

**즐겨찾기**
- [x] 영상의 ♥ 버튼을 눌러 즐겨찾기에 추가·해제한다
- [x] `/favorites`에서 저장한 영상을 본다 (localStorage 영속)

**성능·운영**
- [x] 동일 검색어는 Redis 캐시에서 응답해 YouTube API 쿼터를 소모하지 않는다
- [x] 일일 쿼터 한도에 근접하면 사용자에게 graceful 메시지로 알린다
- [x] 모바일·데스크탑 양쪽에서 반응형으로 동작한다

**컴플라이언스·보안**
- [x] Privacy / Terms 페이지가 노출되고 YouTube API Services 요건을 충족한다
- [x] 90일 지난 데이터는 cron으로 자동 삭제된다 (`RETENTION_DAYS=90` — Privacy 페이지 명시 기간과 일치)
- [x] Supabase public 스키마 테이블에 RLS가 켜져 PostgREST 무단 접근이 차단된다

**향후 (out of scope, 참고)**
- [ ] 사용자 계정 도입 → localStorage 즐겨찾기를 서버 사이드로 마이그레이션
- [ ] 채널 단위 outlier 히스토리 트래킹
- [ ] 검색어 트렌드 대시보드
