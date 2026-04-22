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
4. 프로덕션은 Vercel 빌드 시 `prisma migrate deploy`로 자동 적용 (또는 수동 실행 필요 시 Vercel 환경변수 일회성 사용)

## 배포

- `git push origin main` → Vercel 자동 빌드
- 최신 배포가 `ddeoksang-hunter.vercel.app`에 alias되지 않을 때: `vercel alias set <new-deployment-url> ddeoksang-hunter.vercel.app`

## 아키텍처 메모

- Supabase는 Postgres 호스팅용으로만 사용 (auth/storage/realtime 미사용) → 로컬은 일반 Postgres로 대체 가능
- Upstash Redis: YouTube API 응답 캐싱 + 쿼터 추적. 미설정 시 graceful degradation
- 크론 (`/api/cron/collect`): Vercel Cron이 매일 03:00 KST 실행 → 큐레이션 영상 자동 수집
