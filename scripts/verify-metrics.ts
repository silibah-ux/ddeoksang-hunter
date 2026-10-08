/**
 * Self-checks for the metric and filter logic (no test framework needed):
 *
 *   npx tsx scripts/verify-metrics.ts
 *
 * Exits non-zero if any check fails.
 */
import type { Video } from "../src/types";
import { calculateOutlierScore } from "../src/lib/scoring";
import {
  calculateSubscriberRatio,
  calculateViewsPerDay,
  getAgeDays,
  getViewsPerDay,
  median,
} from "../src/lib/metrics";
import {
  DEFAULT_ADVANCED,
  appendAdvancedParams,
  applyClientFilters,
  countActiveAdvanced,
  initialFilters,
  matchesAdvanced,
  parseAdvancedParams,
  sortVideos,
  type AdvancedFilters,
  type FilterState,
} from "../src/lib/filters";
import {
  computeBaseline,
  deriveUploadsPlaylistId,
  pickBaselineChannels,
  type RecentUpload,
} from "../src/lib/youtube/baseline";

let failed = 0;
function check(name: string, ok: boolean, detail = ""): void {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  ${detail}`}`);
}
const near = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) <= eps;

const NOW = Date.parse("2026-10-08T12:00:00.000Z");
const DAY = 86400000;
const daysAgo = (d: number) => new Date(NOW - d * DAY).toISOString();

function mkVideo(o: Partial<Video> & { subs?: number } = {}): Video {
  const { subs, ...rest } = o;
  return {
    id: "v", title: "t", thumbnailUrl: "https://i.ytimg.com/x.jpg", channelId: "c",
    channel: { id: "c", title: "ch", thumbnailUrl: "", subscriberCount: subs ?? 10000, videoCount: 100, totalViews: 1_000_000 },
    publishedAt: daysAgo(10), viewCount: 100000, likeCount: 5000, commentCount: 500,
    duration: "PT10M", durationSeconds: 600, categoryId: "22", tags: [], description: "",
    outlierScore: 50, outlierBadge: "HIGH", engagementGrade: "A", engagementRate: 6, isSuspectedAd: false,
    ...rest,
  };
}
const withFilters = (patch: Partial<FilterState>, adv: Partial<AdvancedFilters> = {}): FilterState => ({
  ...initialFilters, minSubs: 0, duration: "any", ...patch, advanced: { ...DEFAULT_ADVANCED, ...adv },
});

// ---- metrics ---------------------------------------------------------------
check("median: odd", median([5, 1, 3]) === 3);
check("median: even averages the middle two", median([1, 2, 3, 10]) === 2.5);
check("median: empty is 0", median([]) === 0);
check("median does not mutate input", (() => { const a = [3, 1, 2]; median(a); return a.join() === "3,1,2"; })());
check("age: 10 days", near(getAgeDays(daysAgo(10), NOW), 10));
check("age: future date clamps to 0", getAgeDays(new Date(NOW + DAY).toISOString(), NOW) === 0);
check("age: invalid date is 0", getAgeDays("not-a-date", NOW) === 0);
check("viewsPerDay: 100k over 10 days = 10k", near(calculateViewsPerDay(100000, daysAgo(10), NOW), 10000));
check("viewsPerDay: age floored at 1 day", near(calculateViewsPerDay(5000, new Date(NOW - 3600_000).toISOString(), NOW), 5000));
check("subscriberRatio", near(calculateSubscriberRatio(50000, 10000), 5));
check("subscriberRatio: 0 subs is 0, not Infinity", calculateSubscriberRatio(50000, 0) === 0);
check("getViewsPerDay prefers the stored value", getViewsPerDay(mkVideo({ viewsPerDay: 123 }), NOW) === 123);
check("getViewsPerDay derives when absent (old favorites/DB rows)", near(getViewsPerDay(mkVideo(), NOW), 10000));

// ---- scoring ---------------------------------------------------------------
{
  const args = [100000, 5000, 500, 10000, daysAgo(10)] as const;
  const viaMean = calculateOutlierScore(100000, 1_000_000, 100, 5000, 500, 10000, daysAgo(10));
  const viaBaseline = calculateOutlierScore(100000, 0, 0, 5000, 500, 10000, daysAgo(10), 10000);
  check("score: baseline equal to the channel mean reproduces the mean-based score", near(viaMean, viaBaseline), `${viaMean} vs ${viaBaseline}`);
  const half = calculateOutlierScore(100000, 1_000_000, 100, 5000, 500, 10000, daysAgo(10), 5000);
  check("score: halving the baseline doubles the score", near(half / viaMean, 2, 0.02), `${half / viaMean}`);
  check("score: zero views is 0", calculateOutlierScore(0, 1, 1, 0, 0, 1, daysAgo(1), 100) === 0);
  check("score: no baseline and no channel data is 0 (no divide-by-zero)", calculateOutlierScore(100, 0, 0, 1, 1) === 0);
  check("score: baseline of 0 falls back to the mean", near(calculateOutlierScore(100000, 1_000_000, 100, 5000, 500, 10000, daysAgo(10), 0), viaMean));
  void args;
}

// ---- baselines ------------------------------------------------------------
const up = (id: string, views: number, age: number, dur = 600): RecentUpload =>
  ({ id, views, durationSeconds: dur, publishedAt: daysAgo(age) });
{
  const uploads = [up("a", 1000, 20), up("b", 2000, 25), up("c", 3000, 30), up("d", 4000, 35), up("e", 5000, 40), up("target", 999999, 5)];
  const b = computeBaseline(uploads, { id: "target", durationSeconds: 600 }, NOW);
  check("baseline: median of the others, target excluded", b?.views === 3000 && b.sampleSize === 5, JSON.stringify(b));
}
{
  const uploads = [up("a", 1000, 20), up("b", 2000, 25), up("c", 3000, 30), up("fresh1", 5, 0.5), up("fresh2", 7, 1)];
  const b = computeBaseline(uploads, { id: "x", durationSeconds: 600 }, NOW);
  check("baseline: uploads younger than 3 days are ignored", b?.views === 2000 && b.sampleSize === 3, JSON.stringify(b));
}
{
  const long = [1, 2, 3, 4, 5].map((n) => up(`L${n}`, n * 1000, 10 + n, 900));
  const shorts = [1, 2, 3, 4, 5].map((n) => up(`S${n}`, n * 100000, 10 + n, 30));
  const bShort = computeBaseline([...long, ...shorts], { id: "x", durationSeconds: 40 }, NOW);
  const bLong = computeBaseline([...long, ...shorts], { id: "y", durationSeconds: 800 }, NOW);
  check("baseline: Shorts compared with Shorts", bShort?.views === 300000, JSON.stringify(bShort));
  check("baseline: long-form compared with long-form", bLong?.views === 3000, JSON.stringify(bLong));
}
{
  const few = [up("a", 1000, 20), up("b", 2000, 25)];
  check("baseline: fewer than 3 samples → null (caller uses the mean)", computeBaseline(few, { id: "x", durationSeconds: 600 }, NOW) === null);
  const zero = [up("a", 0, 20), up("b", 0, 25), up("c", 0, 30)];
  check("baseline: all-zero history → null (no divide-by-zero)", computeBaseline(zero, { id: "x", durationSeconds: 600 }, NOW) === null);
  const mixed = [up("S1", 100, 20, 30), up("S2", 100, 25, 30), up("L1", 1000, 20), up("L2", 3000, 25), up("L3", 5000, 30)];
  const b = computeBaseline(mixed, { id: "x", durationSeconds: 40 }, NOW);
  check("baseline: too few same-format samples → uses all uploads", b?.views === 1000 && b.sampleSize === 5, JSON.stringify(b));
}
check("uploads playlist id derived from channel id", deriveUploadsPlaylistId("UCabc123") === "UUabc123");
check("uploads playlist id: non-UC id → null", deriveUploadsPlaylistId("xyz") === null);
{
  const playlists = new Map([["c1", "UU1"], ["c2", "UU2"], ["c3", "UU3"]]);
  const picked = pickBaselineChannels(
    [{ channelId: "c1", naiveRatio: 5 }, { channelId: "c2", naiveRatio: 50 }, { channelId: "c2", naiveRatio: 80 }, { channelId: "c3", naiveRatio: 20 }, { channelId: "nolist", naiveRatio: 999 }],
    playlists, 2
  );
  check("pickBaselineChannels: top outlier channels first, capped, unknown skipped", picked.map((p) => p.id).join() === "c2,c3", picked.map((p) => p.id).join());
  check("pickBaselineChannels: cap of 0 picks nothing", pickBaselineChannels([{ channelId: "c1", naiveRatio: 5 }], playlists, 0).length === 0);
}

// ---- filters --------------------------------------------------------------
{
  const vids = [
    mkVideo({ id: "big", viewCount: 5_000_000, likeCount: 90000, commentCount: 4000, publishedAt: daysAgo(400) }),
    mkVideo({ id: "mid", viewCount: 200_000, likeCount: 8000, commentCount: 300, publishedAt: daysAgo(5) }),
    mkVideo({ id: "low", viewCount: 20_000, likeCount: 900, commentCount: 40, publishedAt: daysAgo(2) }),
  ];
  const ids = (f: FilterState) => applyClientFilters(vids, f, NOW).map((v) => v.id).sort().join();
  check("filter: minViews", ids(withFilters({}, { minViews: 100000 })) === "big,mid");
  check("filter: maxViews", ids(withFilters({}, { maxViews: 100000 })) === "low");
  check("filter: minViews + maxViews range", ids(withFilters({}, { minViews: 100000, maxViews: 1_000_000 })) === "mid");
  check("filter: minLikes", ids(withFilters({}, { minLikes: 8000 })) === "big,mid");
  check("filter: minComments", ids(withFilters({}, { minComments: 1000 })) === "big");
  check("filter: minVelocity (views/day)", ids(withFilters({}, { minVelocity: 30000 })) === "mid", ids(withFilters({}, { minVelocity: 30000 })));
  check("filter: minSubRatio", ids(withFilters({}, { minSubRatio: 100 })) === "big", ids(withFilters({}, { minSubRatio: 100 })));
  check("filter: date range is inclusive of both ends", ids(withFilters({}, { dateFrom: daysAgo(5).slice(0, 10), dateTo: daysAgo(2).slice(0, 10) })) === "low,mid");
  check("filter: dateFrom only", ids(withFilters({}, { dateFrom: daysAgo(3).slice(0, 10) })) === "low");
  check("filter: invalid dates are ignored, not crashing", ids(withFilters({}, { dateFrom: "garbage" })) === "big,low,mid");
  check("filter: custom duration range in minutes", applyClientFilters([mkVideo({ id: "a", durationSeconds: 300 }), mkVideo({ id: "b", durationSeconds: 900 }), mkVideo({ id: "c", durationSeconds: 1500 })], withFilters({}, { minDurationMin: 10, maxDurationMin: 20 }), NOW).map((v) => v.id).join() === "b");
  check("filter: advanced filters combine with AND", ids(withFilters({}, { minViews: 100000, minComments: 1000 })) === "big");
  check("filter: noise removal (<100 subs / <500 views / suspected ad)", applyClientFilters([mkVideo({ id: "tiny", subs: 50 }), mkVideo({ id: "few", viewCount: 100 }), mkVideo({ id: "ad", isSuspectedAd: true }), mkVideo({ id: "ok" })], withFilters({}), NOW).map((v) => v.id).join() === "ok");
  check("filter: period 7d keeps only recent", ids(withFilters({ period: "7d" })) === "low,mid");
  check("filter: sub slider range", applyClientFilters([mkVideo({ id: "s", subs: 2000 }), mkVideo({ id: "m", subs: 20000 })], withFilters({ minSubs: 2, maxSubs: 4 }), NOW).map((v) => v.id).join() === "m");
  check("filter: shorts/no-shorts preset", applyClientFilters([mkVideo({ id: "sh", durationSeconds: 30 }), mkVideo({ id: "lo", durationSeconds: 600 })], withFilters({ duration: "shorts" }), NOW).map((v) => v.id).join() === "sh");
  check("matchesAdvanced: defaults match everything", vids.every((v) => matchesAdvanced(v, DEFAULT_ADVANCED, NOW)));
  check("countActiveAdvanced", countActiveAdvanced({ ...DEFAULT_ADVANCED, minViews: 5, dateFrom: "2026-01-01" }) === 2 && countActiveAdvanced(DEFAULT_ADVANCED) === 0);

  const sorted = (s: FilterState["sort"]) => sortVideos(vids, s, NOW).map((v) => v.id).join();
  check("sort: views", sorted("views") === "big,mid,low");
  check("sort: velocity ranks the fast recent video above the older, bigger one", sorted("velocity") === "mid,big,low", sorted("velocity"));
  check("sort: subRatio", sorted("subRatio") === "big,mid,low");
  check("sort: recent", sorted("recent") === "low,mid,big");
  check("sort does not mutate input", vids.map((v) => v.id).join() === "big,mid,low");
}

// ---- query-string round trip ---------------------------------------------------
{
  const a: AdvancedFilters = { ...DEFAULT_ADVANCED, minViews: 1000, maxViews: 9000, minEngagement: 2.5, minVelocity: 12.5, dateFrom: "2026-09-01", dateTo: "2026-09-30", minDurationMin: 3, maxDurationMin: 30 };
  const sp = new URLSearchParams(); appendAdvancedParams(sp, a);
  const back = parseAdvancedParams(sp);
  check("params: round trip", back.value !== undefined && JSON.stringify(back.value) === JSON.stringify(a), JSON.stringify(back));
  check("params: defaults are not serialised", (() => { const s = new URLSearchParams(); appendAdvancedParams(s, DEFAULT_ADVANCED); return s.toString() === ""; })());
  const bad = (q: string) => parseAdvancedParams(new URLSearchParams(q)).error !== undefined;
  check("params: negative rejected", bad("minViews=-1"));
  check("params: NaN rejected", bad("minViews=abc"));
  check("params: huge value rejected", bad("minViews=1e15"));
  check("params: engagement over 100 rejected", bad("minEngagement=101"));
  check("params: impossible date rejected", bad("dateFrom=2026-02-31"));
  check("params: wrong date format rejected", bad("dateFrom=09/01/2026"));
  check("params: max < min views rejected", bad("minViews=500&maxViews=100"));
  check("params: dateTo before dateFrom rejected", bad("dateFrom=2026-09-10&dateTo=2026-09-01"));
  check("params: empty values are treated as unset", !bad("minViews=&dateFrom="));
}

console.log(failed === 0 ? "\nAll checks passed." : `\n${failed} check(s) FAILED.`);
process.exit(failed === 0 ? 0 : 1);
