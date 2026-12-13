/**
 * 추적 일정과 스냅샷 규칙 (순수 함수).
 *
 * 떡상은 대부분 공개 후 며칠 안에 결정되므로 새 영상일수록 자주 갱신한다.
 * YouTube 정책상 통계는 30일 넘게 보관하지 않으므로 공개 30일이 지나면 추적을 끝낸다.
 */

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

/** 이 나이를 넘으면 추적을 끝내고 정리 작업이 지운다. */
export const TRACK_MAX_AGE_DAYS = 30;

/** 공개 후 이 시간까지는 시간별 스냅샷, 이후는 일별 스냅샷. */
export const HOURLY_SNAPSHOT_HOURS = 72;

/** 영상 나이(시간)별 추적 간격. 위에서부터 처음 맞는 구간을 쓴다. */
export const TRACK_TIERS: { maxAgeHours: number; intervalMinutes: number }[] = [
  { maxAgeHours: 24, intervalMinutes: 20 },
  { maxAgeHours: 72, intervalMinutes: 60 },
  { maxAgeHours: 7 * 24, intervalMinutes: 6 * 60 },
  { maxAgeHours: TRACK_MAX_AGE_DAYS * 24, intervalMinutes: 24 * 60 },
];

/**
 * 추적 틱(10분)이 이만큼 앞서 와도 그 영상을 잡는다.
 * 없으면 직전 실행이 몇 초만 늦어도 다음 틱을 놓쳐 20분 간격이 30분이 된다.
 * 틱과 어긋난 시각에 시작한 영상(발견·인기)도 평균 간격이 목표와 같아진다.
 */
export const TRACK_GRACE_MINUTES = 5;

/** 이 시각 이전에 추적 예정인 영상을 이번 틱에서 갱신한다. */
export function trackDueBefore(now: Date): Date {
  return new Date(now.getTime() + TRACK_GRACE_MINUTES * 60_000);
}

function ageHours(publishedAt: Date, now: Date): number {
  return Math.max(0, (now.getTime() - publishedAt.getTime()) / HOUR_MS);
}

/** 다음 추적 시각. 추적 기간(30일)이 끝났으면 null. */
export function nextTrackAt(publishedAt: Date, now: Date): Date | null {
  const age = ageHours(publishedAt, now);
  const tier = TRACK_TIERS.find((t) => age < t.maxAgeHours);
  if (!tier) return null;
  const next = new Date(now.getTime() + tier.intervalMinutes * 60_000);
  // 마지막 구간에서 30일 경계를 넘기면 추적 종료
  const end = publishedAt.getTime() + TRACK_MAX_AGE_DAYS * DAY_MS;
  return next.getTime() > end ? null : next;
}

export type SnapshotGranularity = "hour" | "day";

/** 지금 찍는 스냅샷이 들어갈 칸: 72시간 전에는 정시, 이후에는 UTC 0시. */
export function snapshotSlot(
  publishedAt: Date,
  now: Date
): { granularity: SnapshotGranularity; bucket: Date } {
  if (ageHours(publishedAt, now) < HOURLY_SNAPSHOT_HOURS) {
    return { granularity: "hour", bucket: new Date(Math.floor(now.getTime() / HOUR_MS) * HOUR_MS) };
  }
  return { granularity: "day", bucket: new Date(Math.floor(now.getTime() / DAY_MS) * DAY_MS) };
}

/** 이보다 짧은 간격의 증가량은 잡음이 커서 시간당 조회수로 쓰지 않는다. */
const MIN_RATE_WINDOW_MS = 10 * 60_000;

/**
 * 직전 측정 대비 시간당 조회수 증가. 직전 측정이 없거나 간격이 너무 짧으면 null.
 * 조회수가 줄어든 경우(스팸 조회 정리 등)는 0으로 본다.
 */
export function viewsPerHour(
  prev: { viewCount: number; at: Date } | null,
  viewCount: number,
  now: Date
): number | null {
  if (!prev) return null;
  const elapsed = now.getTime() - prev.at.getTime();
  if (elapsed < MIN_RATE_WINDOW_MS) return null;
  const gained = Math.max(0, viewCount - prev.viewCount);
  return Math.round((gained / (elapsed / HOUR_MS)) * 10) / 10;
}

/** YouTube 쿼터는 태평양 시간 자정에 초기화된다. 지금이 속한 쿼터 날의 시작 시각. */
export function quotaDayStart(now: Date): Date {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZoneName: "longOffset",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  // longOffset: "GMT-08:00" / "GMT-07:00"
  const offset = get("timeZoneName").replace("GMT", "") || "+00:00";
  return new Date(`${get("year")}-${get("month")}-${get("day")}T00:00:00${offset}`);
}
