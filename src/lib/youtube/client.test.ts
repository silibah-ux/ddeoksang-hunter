import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { youtubeGet, withQuotaMeter, BudgetExceededError, YouTubeAPIError, type QuotaMeter } from "./client";

process.env.YOUTUBE_API_KEY = "test-key";
delete process.env.YOUTUBE_API_KEY_BACKUP;
delete process.env.UPSTASH_REDIS_REST_URL;

let fetchCalls = 0;
function mockFetch(handler: () => Response | Promise<Response>) {
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    fetchCalls++;
    assert.ok(init?.signal, "every request carries a timeout signal");
    return handler();
  }) as typeof fetch;
}
const ok = () => new Response(JSON.stringify({ items: [] }), { status: 200 });

beforeEach(() => {
  fetchCalls = 0;
});

test("successful calls are charged their full cost", async () => {
  mockFetch(ok);
  const meter: QuotaMeter = { limit: 1000, used: 0 };
  await withQuotaMeter(meter, async () => {
    await youtubeGet("search", { q: "x" });
    await youtubeGet("videos", { id: "a" });
  });
  assert.equal(meter.used, 101);
});

test("a failed request is charged 1 unit", async () => {
  mockFetch(() => new Response('{"error":{"errors":[{"reason":"badRequest"}]}}', { status: 400 }));
  const meter: QuotaMeter = { limit: 1000, used: 0 };
  await assert.rejects(
    withQuotaMeter(meter, () => youtubeGet("search", { q: "x" })),
    (err) => err instanceof YouTubeAPIError && err.status === 400
  );
  assert.equal(meter.used, 1);
});

test("a call over the job budget is refused before it is sent", async () => {
  mockFetch(ok);
  const meter: QuotaMeter = { limit: 50, used: 0 };
  await assert.rejects(withQuotaMeter(meter, () => youtubeGet("search", { q: "x" })), BudgetExceededError);
  assert.equal(fetchCalls, 0);
  assert.equal(meter.used, 0);
});

test("concurrent calls cannot overshoot the budget", async () => {
  mockFetch(() => new Promise((resolve) => setTimeout(() => resolve(ok()), 20)));
  const meter: QuotaMeter = { limit: 3, used: 0 };
  const results = await withQuotaMeter(meter, () =>
    Promise.allSettled(Array.from({ length: 5 }, () => youtubeGet("videos", { id: "a" })))
  );
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 3);
  assert.equal(fetchCalls, 3);
  assert.equal(meter.used, 3);
});

test("a request that times out or drops stays charged", async () => {
  mockFetch(() => Promise.reject(new DOMException("timed out", "TimeoutError")));
  const meter: QuotaMeter = { limit: 1000, used: 0 };
  await assert.rejects(withQuotaMeter(meter, () => youtubeGet("search", { q: "x" })));
  assert.equal(meter.used, 100);
});

test("a key out of quota costs the job nothing", async () => {
  mockFetch(() => new Response('{"error":{"errors":[{"reason":"quotaExceeded"}]}}', { status: 403 }));
  const meter: QuotaMeter = { limit: 1000, used: 0 };
  await assert.rejects(withQuotaMeter(meter, () => youtubeGet("search", { q: "x" })));
  assert.equal(meter.used, 0);
});
