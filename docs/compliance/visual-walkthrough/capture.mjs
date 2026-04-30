// One-shot capture script. Reads YOUTUBE_API_KEY from .env.local and exercises
// the same three endpoints `src/lib/youtube/service.ts` calls in production.
// Saves redacted request URLs to outbound.log and full responses to *.json.
// Run: node docs/compliance/visual-walkthrough/capture.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../../..");
const captureDir = resolve(__dirname, "captures");

const env = readFileSync(resolve(repoRoot, ".env.local"), "utf8");
const apiKey = env
  .split("\n")
  .find((l) => l.startsWith("YOUTUBE_API_KEY="))
  ?.split("=")[1]
  ?.replace(/^"|"$/g, "")
  ?.trim();
if (!apiKey) throw new Error("YOUTUBE_API_KEY missing in .env.local");

const BASE = "https://www.googleapis.com/youtube/v3";
const log = [];

const REDACT = (url) => url.replace(apiKey, "<YOUTUBE_API_KEY>");

async function get(endpoint, params, tag) {
  const sp = new URLSearchParams({ ...params, key: apiKey });
  const url = `${BASE}/${endpoint}?${sp}`;
  const ts = new Date().toISOString();
  log.push(`[${ts}] [YT-CLIENT] GET ${REDACT(url)}`);
  console.log(log.at(-1));
  const r = await fetch(url, { headers: { Accept: "application/json" } });
  log.push(
    `[${new Date().toISOString()}] [YT-CLIENT] ${r.status} ${r.statusText} - ${tag}`
  );
  console.log(log.at(-1));
  if (!r.ok) throw new Error(`${endpoint} failed: ${r.status}`);
  return r.json();
}

const QUERY = "K-POP";

// 1. search.list
const search = await get(
  "search",
  {
    part: "snippet",
    type: "video",
    maxResults: "50",
    q: QUERY,
    order: "relevance",
    regionCode: "KR",
    relevanceLanguage: "ko",
  },
  "search.list"
);
writeFileSync(resolve(captureDir, "01-search.json"), JSON.stringify(search, null, 2));

// 2. videos.list (first 5 IDs only - keep capture file small)
const videoIds = search.items
  .map((i) => i.id.videoId)
  .filter(Boolean)
  .slice(0, 5);
const videos = await get(
  "videos",
  {
    part: "snippet,statistics,contentDetails",
    id: videoIds.join(","),
  },
  "videos.list"
);
writeFileSync(resolve(captureDir, "02-videos.json"), JSON.stringify(videos, null, 2));

// 3. channels.list (deduped channel IDs from those 5 videos)
const channelIds = Array.from(
  new Set(videos.items.map((v) => v.snippet.channelId))
);
const channels = await get(
  "channels",
  {
    part: "snippet,statistics",
    id: channelIds.join(","),
  },
  "channels.list"
);
writeFileSync(resolve(captureDir, "03-channels.json"), JSON.stringify(channels, null, 2));

writeFileSync(resolve(captureDir, "outbound.log"), log.join("\n") + "\n");
console.log("\nDone. Files saved to", captureDir);
