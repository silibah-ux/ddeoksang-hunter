import { test } from "node:test";
import assert from "node:assert/strict";
import { nextTrackAt, snapshotSlot, viewsPerHour, quotaDayStart, trackDueBefore } from "./schedule";

const H = 3_600_000;
const now = new Date("2026-12-13T10:25:00Z");
const publishedHoursAgo = (h: number) => new Date(now.getTime() - h * H);
const minutesUntil = (d: Date | null) => (d ? (d.getTime() - now.getTime()) / 60_000 : null);

test("tracking interval depends on video age", () => {
  assert.equal(minutesUntil(nextTrackAt(publishedHoursAgo(2), now)), 20);
  assert.equal(minutesUntil(nextTrackAt(publishedHoursAgo(30), now)), 60);
  assert.equal(minutesUntil(nextTrackAt(publishedHoursAgo(100), now)), 360);
  assert.equal(minutesUntil(nextTrackAt(publishedHoursAgo(10 * 24), now)), 1440);
});

test("tracking ends at 30 days", () => {
  assert.equal(nextTrackAt(publishedHoursAgo(30 * 24), now), null);
  // 29.5일: 하루 뒤면 30일을 넘으므로 종료
  assert.equal(nextTrackAt(publishedHoursAgo(29.5 * 24), now), null);
  assert.notEqual(nextTrackAt(publishedHoursAgo(28 * 24), now), null);
});

test("snapshots are hourly for 72h, then daily", () => {
  const early = snapshotSlot(publishedHoursAgo(5), now);
  assert.equal(early.granularity, "hour");
  assert.equal(early.bucket.toISOString(), "2026-12-13T10:00:00.000Z");
  const late = snapshotSlot(publishedHoursAgo(80), now);
  assert.equal(late.granularity, "day");
  assert.equal(late.bucket.toISOString(), "2026-12-13T00:00:00.000Z");
});

test("views per hour", () => {
  assert.equal(viewsPerHour(null, 100, now), null);
  assert.equal(viewsPerHour({ viewCount: 100, at: new Date(now.getTime() - 5 * 60_000) }, 200, now), null);
  assert.equal(viewsPerHour({ viewCount: 1000, at: new Date(now.getTime() - 30 * 60_000) }, 1600, now), 1200);
  assert.equal(viewsPerHour({ viewCount: 1000, at: new Date(now.getTime() - H) }, 900, now), 0);
});

test("quota day starts at Pacific midnight", () => {
  // 12월 = PST (UTC-8)
  assert.equal(quotaDayStart(now).toISOString(), "2026-12-13T08:00:00.000Z");
  assert.equal(quotaDayStart(new Date("2026-12-13T07:59:00Z")).toISOString(), "2026-12-12T08:00:00.000Z");
  // 7월 = PDT (UTC-7)
  assert.equal(quotaDayStart(new Date("2026-07-01T12:00:00Z")).toISOString(), "2026-07-01T07:00:00.000Z");
});

test("a 20-minute video is picked up on the second 10-minute tick even if the last run was late", () => {
  // 틱 00:00에 실행이 3초 늦게 시작 → 다음 추적 예정 00:20:03
  const tick0 = new Date("2026-12-13T10:00:03Z");
  const due = nextTrackAt(publishedHoursAgo(2), tick0)!;
  const tick2 = new Date("2026-12-13T10:20:00Z");
  assert.ok(due > tick2, "without grace it would wait for the 10:30 tick");
  assert.ok(due <= trackDueBefore(tick2), "grace lets the 10:20 tick take it");
  // 다음 틱(10:10)에는 아직 잡히지 않는다
  assert.ok(due > trackDueBefore(new Date("2026-12-13T10:10:00Z")));
});
