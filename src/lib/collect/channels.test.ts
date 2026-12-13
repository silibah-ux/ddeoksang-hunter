import { test } from "node:test";
import assert from "node:assert/strict";
import { baselineFor, summarizeUploads } from "./channels";

const now = Date.parse("2026-12-13T00:00:00Z");
const daysAgo = (d: number) => new Date(now - d * 86_400_000).toISOString();
const upload = (i: number, views: number, durationSeconds: number, ageDays = 10) => ({
  id: `v${i}`,
  views,
  durationSeconds,
  publishedAt: daysAgo(ageDays),
});

test("summarizes per-format medians from mature uploads", () => {
  const uploads = [
    ...[100, 200, 300, 400, 500].map((v, i) => upload(i, v, 30)), // shorts
    ...[1000, 2000, 3000].map((v, i) => upload(10 + i, v, 600)), // long
    upload(99, 999999, 600, 1), // too new, excluded
  ];
  const s = summarizeUploads(uploads, now);
  assert.equal(s.baselineShortViews, 300);
  assert.equal(s.baselineShortCount, 5);
  assert.equal(s.baselineLongViews, 2000);
  assert.equal(s.baselineLongCount, 3);
  assert.equal(s.baselineAnyCount, 8);
});

test("picks same-format baseline only with enough samples", () => {
  const ch = {
    baselineShortViews: 300, baselineShortCount: 5,
    baselineLongViews: 2000, baselineLongCount: 3,
    baselineAnyViews: 450, baselineAnyCount: 8,
  };
  assert.equal(baselineFor(ch, 30), 300); // short: 5 samples
  assert.equal(baselineFor(ch, 600), 450); // long: 3 samples < 5 → any
  assert.equal(
    baselineFor({ ...ch, baselineAnyCount: 2, baselineLongCount: 2 }, 600),
    undefined
  );
});
