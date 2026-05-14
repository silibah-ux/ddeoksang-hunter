# OutlierScope (떡상헌터)

YouTube 채널의 평균 조회수 대비 비정상적으로 잘 터진 "떡상" 영상을 자동으로 발굴해 보여주는 도구.

## 앱 실행

```bash
npm run dev
```

처음 셋업할 때만 추가로:

```bash
# 1. Docker Desktop이 실행 중이어야 함
# 2. Postgres 컨테이너 + 마이그레이션 + seed
npm install
npm run db:up
npm run db:reset

# 3. 환경변수 — .env.example을 참고해 .env.local 작성 (YouTube API 키 필수)
cp .env.example .env.local
# YOUTUBE_API_KEY=... 등 채우기

# 4. 개발 서버
npm run dev
```

http://localhost:3000 에서 확인.

## 필수 환경변수

- `DATABASE_URL` — Postgres 연결 문자열. 로컬은 `postgresql://postgres:postgres@localhost:5432/outlierscope`
- `YOUTUBE_API_KEY` — Google Cloud Console에서 YouTube Data API v3 활성화 후 발급

선택:
- `YOUTUBE_API_KEY_BACKUP` — 일일 쿼터 초과 시 자동 전환
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` — 미설정 시 캐싱/쿼터 추적 비활성 (graceful degrade)
- `CRON_SECRET` — Vercel Cron 인증
- `NEXT_PUBLIC_USE_MOCK_DATA=true` — 실제 API 호출 없이 mock 데이터로 화면 확인

## DB 스크립트

| 스크립트 | 동작 |
|---------|------|
| `npm run db:up` | Postgres 컨테이너 시작 |
| `npm run db:down` | 컨테이너 중지 (데이터 유지) |
| `npm run db:reset` | 데이터 삭제 후 재시작 + 마이그레이션 + seed |
| `npm run db:seed` | seed 데이터 재투입 |
| `npm run db:studio` | Prisma Studio로 DB GUI |

## 배포

`git push origin main` → Vercel 자동 빌드. 프로덕션 alias는 `ddeoksang-hunter.vercel.app`.

## 더 자세히

- 아키텍처/제품 정의: [`PLAN.md`](./PLAN.md)
- 개발 운영 가이드: [`CLAUDE.md`](./CLAUDE.md)
- YouTube API 컴플라이언스 문서: [`docs/compliance/`](./docs/compliance/)
