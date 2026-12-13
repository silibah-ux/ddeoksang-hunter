-- 사전 수집형 구조: 추적 일정, 조회수 시계열, 수집 키워드, 실행 기록.

-- AlterTable
ALTER TABLE "Channel" ADD COLUMN     "baselineAnyCount" INTEGER,
ADD COLUMN     "baselineAnyViews" DOUBLE PRECISION,
ADD COLUMN     "baselineLongCount" INTEGER,
ADD COLUMN     "baselineLongViews" DOUBLE PRECISION,
ADD COLUMN     "baselineShortCount" INTEGER,
ADD COLUMN     "baselineShortViews" DOUBLE PRECISION,
ADD COLUMN     "baselineUpdatedAt" TIMESTAMP(3),
ADD COLUMN     "uploadsPlaylistId" TEXT;

-- AlterTable
ALTER TABLE "Video" ADD COLUMN     "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "lastTrackedAt" TIMESTAMP(3),
ADD COLUMN     "nextTrackAt" TIMESTAMP(3),
ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'search',
ADD COLUMN     "viewsPerHour" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "VideoSnapshot" (
    "videoId" TEXT NOT NULL,
    "granularity" TEXT NOT NULL,
    "bucket" TIMESTAMP(3) NOT NULL,
    "viewCount" BIGINT NOT NULL,
    "likeCount" BIGINT NOT NULL,
    "commentCount" BIGINT NOT NULL,
    "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VideoSnapshot_pkey" PRIMARY KEY ("videoId","granularity","bucket")
);

-- CreateTable
CREATE TABLE "Keyword" (
    "id" SERIAL NOT NULL,
    "keyword" TEXT NOT NULL,
    "region" TEXT NOT NULL DEFAULT 'KR',
    "category" TEXT,
    "source" TEXT NOT NULL DEFAULT 'seed',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "requestCount" INTEGER NOT NULL DEFAULT 0,
    "lastRequestedAt" TIMESTAMP(3),
    "lastSearchedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Keyword_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CollectionRun" (
    "id" SERIAL NOT NULL,
    "job" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "unitsUsed" INTEGER NOT NULL DEFAULT 0,
    "stats" JSONB,
    "errors" JSONB,

    CONSTRAINT "CollectionRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VideoSnapshot_bucket_idx" ON "VideoSnapshot"("bucket");

-- CreateIndex
CREATE UNIQUE INDEX "Keyword_keyword_region_key" ON "Keyword"("keyword", "region");

-- CreateIndex
CREATE INDEX "CollectionRun_job_startedAt_idx" ON "CollectionRun"("job", "startedAt");

-- CreateIndex
CREATE INDEX "Video_nextTrackAt_idx" ON "Video"("nextTrackAt");

-- AddForeignKey
ALTER TABLE "VideoSnapshot" ADD CONSTRAINT "VideoSnapshot_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "Video"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Supabase rls_disabled_in_public 경고 방지 (정책 없음 = PostgREST 차단, Prisma는 BYPASSRLS)
ALTER TABLE "public"."VideoSnapshot" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Keyword" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."CollectionRun" ENABLE ROW LEVEL SECURITY;

-- 기존 영상: 발견 시각은 생성 시각으로, 공개 30일 이내 영상은 바로 추적 대상에 넣는다
UPDATE "Video" SET "discoveredAt" = "createdAt";
UPDATE "Video" SET "nextTrackAt" = CURRENT_TIMESTAMP
WHERE "publishedAt" > CURRENT_TIMESTAMP - INTERVAL '30 days';

-- 시드 키워드 (기존 src/lib/cron/seed-keywords.ts의 10개)
INSERT INTO "Keyword" ("keyword", "region", "category", "source") VALUES
  ('먹방', 'KR', 'Food', 'seed'),
  ('코딩', 'KR', 'Tech', 'seed'),
  ('여행', 'KR', 'Travel', 'seed'),
  ('K-POP', 'KR', 'Music', 'seed'),
  ('게임', 'KR', 'Gaming', 'seed'),
  ('뷰티', 'KR', 'Beauty', 'seed'),
  ('운동', 'KR', 'Fitness', 'seed'),
  ('브이로그', 'KR', 'Vlog', 'seed'),
  ('주식', 'KR', 'Finance', 'seed'),
  ('요리', 'KR', 'Food', 'seed')
ON CONFLICT ("keyword", "region") DO NOTHING;
