import { test } from "node:test";
import assert from "node:assert/strict";
import { worthTracking } from "./ingest";

const now = new Date("2026-12-13T00:00:00Z");
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000);
const base = { subscriberCount: 5000, isAd: false, outlierScore: 1, viewCount: 50 };

test("fresh videos are tracked regardless of score", () => {
  assert.equal(worthTracking(base, hoursAgo(10), now), true);
});

test("older videos need an outlier score", () => {
  assert.equal(worthTracking(base, hoursAgo(100), now), false);
  assert.equal(worthTracking({ ...base, outlierScore: 25, viewCount: 800 }, hoursAgo(100), now), true);
});

test("noise channels and suspected ads are skipped", () => {
  assert.equal(worthTracking({ ...base, subscriberCount: 50 }, hoursAgo(1), now), false);
  assert.equal(worthTracking({ ...base, isAd: true }, hoursAgo(1), now), false);
});
