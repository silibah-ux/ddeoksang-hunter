/**
 * 수집 작업 실행기: 실행 기록(CollectionRun), 작업별 하루 쿼터 예산, 시간 예산.
 */
import { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";
import { withQuotaMeter, type QuotaMeter } from "@/lib/youtube/client";
import { quotaDayStart } from "./schedule";

export type JobName = "discover" | "popular" | "track" | "channels" | "cleanup";

/**
 * 작업별 하루 쿼터 예산 (키 1개 = 10,000유닛 기준, 합계 9,400).
 * 설계안의 계산: 발견 3,060 + 기준선, 인기 210 + 기준선, 추적 약 3,200, 채널 420 + 기준선 갱신.
 * 추적이 가장 중요하므로 예산이 빠듯하면 발견 키워드 수를 먼저 줄인다.
 */
export const JOB_DAILY_BUDGET: Record<JobName, number> = {
  discover: 4000,
  popular: 800,
  track: 3600,
  channels: 1000,
  cleanup: 0,
};

/** Vercel 함수 최대 300초 안에 기록·응답까지 끝내기 위한 작업 시간 예산 */
export const JOB_TIME_BUDGET_MS = 240_000;

export interface JobContext {
  now: Date;
  stats: Record<string, number>;
  errors: string[];
  /** 시간 예산이 남았는지 */
  hasTime(): boolean;
  count(key: string, n?: number): void;
}

export interface JobResult {
  job: JobName;
  runId: number | null;
  skipped?: string;
  unitsUsed: number;
  unitLimit: number;
  durationMs: number;
  stats: Record<string, number>;
  errors: string[];
}

interface RunOptions {
  /** 한 번 실행에서 쓸 수 있는 최대 유닛 (하루 예산 남은 양과 비교해 작은 쪽) */
  perRunLimit?: number;
  /** 실행 전에 확인: 문자열을 돌려주면 그 이유로 건너뛴다 */
  skipIf?: (now: Date) => Promise<string | null>;
}

/** 오늘(쿼터 날 기준) 이 작업이 쓴 유닛 */
export async function unitsUsedToday(job: JobName, now: Date): Promise<number> {
  const agg = await getPrisma().collectionRun.aggregate({
    where: { job, startedAt: { gte: quotaDayStart(now) } },
    _sum: { unitsUsed: true },
  });
  return agg._sum.unitsUsed ?? 0;
}

export async function runJob(
  job: JobName,
  options: RunOptions,
  fn: (ctx: JobContext) => Promise<void>
): Promise<JobResult> {
  const prisma = getPrisma();
  const now = new Date();
  const started = Date.now();
  const stats: Record<string, number> = {};
  const errors: string[] = [];
  const base = { job, stats, errors };

  const skipped = options.skipIf ? await options.skipIf(now) : null;
  if (skipped) {
    return { ...base, runId: null, skipped, unitsUsed: 0, unitLimit: 0, durationMs: Date.now() - started };
  }

  const dailyLeft = Math.max(0, JOB_DAILY_BUDGET[job] - (await unitsUsedToday(job, now)));
  const limit = Math.min(dailyLeft, options.perRunLimit ?? Infinity);
  const meter: QuotaMeter = { limit, used: 0 };

  const run = await prisma.collectionRun.create({ data: { job, startedAt: now } });

  const ctx: JobContext = {
    now,
    stats,
    errors,
    hasTime: () => Date.now() - started < JOB_TIME_BUDGET_MS,
    count: (key, n = 1) => {
      stats[key] = (stats[key] ?? 0) + n;
    },
  };

  try {
    await withQuotaMeter(meter, () => fn(ctx));
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  }

  const durationMs = Date.now() - started;
  await prisma.collectionRun.update({
    where: { id: run.id },
    data: {
      finishedAt: new Date(),
      unitsUsed: meter.used,
      stats: { ...stats, unitLimit: Number.isFinite(limit) ? limit : -1, durationMs },
      errors: errors.length ? errors.slice(0, 50) : undefined,
    },
  });

  return { ...base, runId: run.id, unitsUsed: meter.used, unitLimit: limit, durationMs };
}

/** 같은 작업이 이미 돌고 있으면(최근 시작, 아직 안 끝남) 건너뛴다. */
export function skipIfRunning(job: JobName, withinMs = 9 * 60_000) {
  return async (now: Date): Promise<string | null> => {
    const running = await getPrisma().collectionRun.findFirst({
      where: { job, finishedAt: null, startedAt: { gte: new Date(now.getTime() - withinMs) } },
      select: { id: true },
    });
    return running ? `run ${running.id} is still in progress` : null;
  };
}

/** 여러 건너뛰기 조건 중 처음 걸리는 것 */
export function skipWhen(...checks: ((now: Date) => Promise<string | null>)[]) {
  return async (now: Date): Promise<string | null> => {
    for (const check of checks) {
      const reason = await check(now);
      if (reason) return reason;
    }
    return null;
  };
}

/** 오늘(쿼터 날 기준) 이미 오류 없이 끝난 실행이 있으면 건너뛴다. */
export function skipIfDoneToday(job: JobName) {
  return async (now: Date): Promise<string | null> => {
    const done = await getPrisma().collectionRun.findFirst({
      where: { job, finishedAt: { not: null }, startedAt: { gte: quotaDayStart(now) }, errors: { equals: Prisma.DbNull } },
      select: { id: true },
    });
    return done ? `already completed today (run ${done.id})` : null;
  };
}
