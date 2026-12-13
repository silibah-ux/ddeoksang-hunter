# OutlierScope (떡상헌터)

YouTube 아웃라이어 영상 발굴기 — Next.js 14 + Prisma + PostgreSQL + Upstash Redis, Vercel 배포.

## 로컬 개발 시작

```bash
# 1. Docker Postgres 실행 (최초 1회 빌드, 이후 수초)
npm run db:up

# 2. 마이그레이션 적용 + 시드 25개 영상 투입 (DB 완전 리셋도 됨)
npm run db:reset

# 3. 개발 서버
npm run dev
```

이후부터는 `npm run dev`만으로 충분. 컨테이너는 백그라운드에서 계속 실행됩니다.

## DB 관련 스크립트

| 스크립트 | 동작 |
|---------|------|
| `npm run db:up` | Postgres 컨테이너 시작 |
| `npm run db:down` | 컨테이너 중지 (데이터 유지) |
| `npm run db:reset` | 데이터 삭제 후 재시작 + 마이그레이션 + 시드 |
| `npm run db:seed` | 시드 데이터 재투입 (기존 데이터 삭제 후) |
| `npm run db:studio` | Prisma Studio로 DB GUI 열기 |

## Env 구조

- `.env` — **Prisma CLI가 읽는 파일**. `DATABASE_URL`만. (gitignored)
- `.env.local` — **Next.js가 읽는 파일**. YouTube API 키, Redis, 기타. (gitignored)
- `.env.example` — 커밋되는 템플릿
- `.env.local.backup` — 프로덕션 URL 백업 (로컬에만 존재, gitignored)

프로덕션 DB에 일회성으로 연결해야 할 땐:
```bash
DATABASE_URL="<prod_url>" npm run <cmd>
```

## 스키마 변경 플로우

1. `prisma/schema.prisma` 수정
2. `npx prisma migrate dev --name <change_description>` — 로컬 적용 + 마이그레이션 파일 생성
3. 커밋 (`prisma/migrations/` 포함) + 배포
4. 프로덕션 DB에는 **자동 적용되지 않음** (build는 `prisma generate && next build`뿐). 배포 후 수동으로 적용:
   ```bash
   DATABASE_URL="<prod_url>" npx prisma migrate deploy
   ```
   pgbouncer 풀러 URL에서 막히면 Supabase direct connection URL(5432)을 사용.
5. 새 테이블을 만들면 같은 마이그레이션에서 `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` 추가 (Supabase `rls_disabled_in_public` 경고 방지). `_prisma_migrations`는 `20261008000000_enable_rls_on_prisma_migrations`에서 처리됨.

## 배포

- `git push origin main` → Vercel 자동 빌드
- 최신 배포가 `ddeoksang-hunter.vercel.app`에 alias되지 않을 때: `vercel alias set <new-deployment-url> ddeoksang-hunter.vercel.app`

## 아키텍처 메모

- Supabase는 Postgres 호스팅용으로만 사용 (auth/storage/realtime 미사용) → 로컬은 일반 Postgres로 대체 가능
- Upstash Redis: YouTube API 응답 캐싱 + 쿼터 추적. 미설정 시 graceful degradation
- 사전 수집 (`src/lib/collect/`): 서버가 미리 모아 DB에 넣고, 화면은 DB만 읽는다. 작업 5개, 각각 `/api/cron/<작업>`:
  | 작업 | 주기 | 스케줄러 |
  |---|---|---|
  | discover (키워드 검색) | 하루 1회 08:30 UTC | Vercel Cron |
  | channels (구독자·기준선) | 하루 1회 09시대 UTC | Vercel Cron |
  | cleanup (스냅샷 합치기, 30일 보관) | 하루 1회 10시대 UTC | Vercel Cron |
  | track (영상 갱신·스냅샷) | 10분 | Supabase Cron (`docs/supabase-cron.sql`) |
  | popular (인기 목록) | 1시간 | Supabase Cron |
  - Vercel Hobby 크론은 하루 1회만 되므로 하루보다 잦은 작업은 Supabase Cron이 pg_net으로 엔드포인트를 부른다. 인증은 모두 `CRON_SECRET` Bearer.
  - YouTube 쿼터는 태평양 시간 자정(서머타임 중 07:00 UTC, 이후 08:00 UTC)에 초기화되므로 discover는 초기화 직후인 08:30 UTC. discover는 쿼터 날마다 한 번만 실제로 검색한다(`/api/cron/collect`는 discover와 같다).
  - 작업별 하루 쿼터 예산은 `JOB_DAILY_BUDGET`(`src/lib/collect/runs.ts`), 사용량과 오류는 `CollectionRun` 테이블에 남는다.
  - 추적 간격은 영상 나이별(24시간 이내 20분 → 30일 이내 하루), 공개 30일이 지나면 추적 종료·삭제 (YouTube 정책: 통계 30일 초과 보관 금지).
  - 발견 키워드는 `Keyword` 테이블 (코드 배포 없이 SQL로 추가·비활성화).
- 테스트: `npm test` (순수 함수 단위 테스트, `*.test.ts`)
