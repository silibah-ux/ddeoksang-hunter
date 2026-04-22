# YouTube Data API v3 — Compliance Walkthrough

**Project:** 떡상헌터 (DdeoksangHunter / OutlierScope)
**Public URL:** https://ddeoksang-hunter.vercel.app
**Repository:** https://github.com/silibah-ux/ddeoksang-hunter
**Contact:** silibah@gmail.com
**Last updated:** 2026-04-22

> This document explains, in English, how the application uses YouTube Data API v3. The user-facing UI is in Korean. Each screenshot includes an English caption describing the feature.

---

## 1. What the App Does (in one paragraph)

DdeoksangHunter helps Korean content creators discover *outlier videos* — videos whose view counts vastly exceed their channel's average. The app accepts a keyword, calls YouTube Data API v3 to fetch **public** video/channel metadata, computes an "Outlier Score" (view ratio vs. channel average, with engagement/recency/channel-size bonuses), and renders a sortable grid of results. A daily cron job pre-collects 10 fixed keywords into a database for a "Today's Outliers" curated feed. The app stores **no user PII**, has **no authentication**, and accesses **only public** YouTube metadata.

---

## 2. YouTube API Endpoints Used

| Endpoint | Purpose | Parts Requested | Quota Cost | Call Frequency |
|---|---|---|---|---|
| `search.list` | Resolve keyword → list of video IDs | `snippet` | **100** | Per user search (and per cron keyword) |
| `videos.list` | Fetch statistics / duration for those IDs | `snippet,statistics,contentDetails` | **1** | Batched (50 IDs per call) |
| `channels.list` | Fetch subscriber/totalViews/videoCount for channel IDs | `snippet,statistics` | **1** | Batched + deduplicated per search |

**Typical quota per user search:** `100 + 1 + 1 = 102 units`.
**Source files:** `src/lib/youtube/service.ts`, `src/lib/youtube/api.ts`.

All three endpoints return **public** metadata that YouTube itself exposes on youtube.com. We never request private analytics, payment data, viewer identity, or creator dashboards.

---

## 3. End-to-End User Flow (with screenshots)

### Step 1 — Home screen

![Home screen](screenshots/01-home-search.png)

The user lands on the home screen and sees:
- A **search input** (placeholder: *"Enter keyword and press Enter (blank = search all trending outliers)"*)
- **Category chips** (All / Gaming / Music / Entertainment / Education / Tech / Sports / News / Comedy / How-to / Vlog / Film) — these map to YouTube's standard category IDs (20, 10, 24, 27, 28, 17, 25, 23, 26, 22, 1).
- **Filters**: Region, Sort (Outlier Score / Views / Engagement / Recent), Date range (7d / 30d / 90d / 1y / All), Duration (Shorts Only / No Shorts / Short / Medium / Long).
- **Sliders**: Minimum Outlier Score (0x–200x), Minimum Subscribers, Maximum Subscribers.
- **Trending keyword chips** (popular pre-filled search terms).

No API call is made until the user submits a search. The home screen is purely static.

---

### Step 2 — Outlier Score formula (transparency panel)

![Score formula explanation](screenshots/02-score-formula-panel.png)

Clicking **"점수 계산 방식"** (*"How the Score is Calculated"*) expands a panel explaining:

- **Outlier Score** = channel-average-multiple of views, weighted by likes + comments (comments count 2× vs likes). Badges: `MEGA 100x+`, `HIGH 50x+`, `GOOD 25x+`, `AVG <25x`.
- **Engagement Rate** = `(likes + comments × 2) / views`. Grades: S ≥15%, A+ ≥10%, A ≥5%, B ≥2%, C <2%.
- **Auto-exclusions**: channels with <100 subscribers, videos with <500 views, engagement rate <0.3% (suspected ads).

This is a transparent, deterministic algorithm running purely on public metrics.

---

### Step 3 — Search results

![Search results for "K-POP"](screenshots/03-search-results-kpop.png)

When the user enters a keyword (here, *"K-POP"*) and submits:

1. Frontend sends `GET /api/videos/search?q=K-POP&region=KR&sort=outlier&page=1`.
2. Backend (`src/app/api/videos/search/route.ts`) validates params and delegates to `src/lib/youtube/service.ts`.
3. `service.ts` makes three YouTube API calls:
   - `search.list` with `type=video`, `q=K-POP`, `regionCode=KR`, `relevanceLanguage=ko`, `order=relevance`, `maxResults=50`
   - `videos.list` with the 50 IDs, `part=snippet,statistics,contentDetails`
   - `channels.list` with the unique channel IDs, `part=snippet,statistics`
4. Outlier Score and Engagement Rate are computed **client-side in our Node server** — no YouTube API call for scoring.
5. Result is cached in Redis for 1 hour (keyed by query+filters).

Each card shows: thumbnail, title, channel, subscriber count, views, likes, comments, Outlier badge, Engagement grade, relative age. Cards are clickable.

---

### Step 4 — Video detail modal

![Video detail modal](screenshots/04-video-detail-modal.png)

Clicking a card opens a modal with:
- Full thumbnail, channel info (subscribers, total video count)
- **"YouTube에서 보기" (Watch on YouTube)** button → `https://www.youtube.com/watch?v={videoId}` (the canonical YouTube page, opens in new tab)
- Stats: Views, Likes, Comments
- **떡상 분석 (Outlier Analysis)** section:
  - Average Views / Video (channel baseline)
  - Views / Subscribers ratio
  - Outlier Score (with badge)
  - Engagement Rate (with grade)
- Progress bar visualizing the score (0x → 25x → 50x → 100x+)
- Tag pills (original YouTube tags from `snippet.tags`)

**No additional API calls are made when opening the modal** — all data is already in the search result payload.

---

### Step 5 — Curated feed ("Today's Outliers")

![Curated feed](screenshots/05-curated-feed.png)

A separate page `/curated` reads pre-collected videos from our PostgreSQL database. **This page makes zero YouTube API calls** — it only queries our own DB. The data is populated by a daily cron job (see Section 5).

The user can sort by Outlier Score / Views / Engagement / Recent, and set a minimum score threshold (30+ / 50+ (HIGH) / 100+ (MEGA)).

---

## 4. Quota Management

**Source:** `src/lib/redis.ts` (`trackQuotaUsage`, `getRemainingQuota`)

- **Daily cap assumption:** 10,000 units (default YouTube API quota).
- **Cron budget:** ≤ 1,020 units/day (10% safety margin).
- **User search budget:** ~8,980 units/day remaining = ~88 searches/day at current allocation.
- **Tracking:** every YouTube API call increments a counter in Upstash Redis with key `quota:YYYY-MM-DD` (TTL 25h). This is observational, not enforced.
- **Key rotation:** if the primary API key returns HTTP 403 (quota exceeded), the backend automatically retries with `YOUTUBE_API_KEY_BACKUP`.
- **Caching (Redis, 1h TTL):** first-page user search results are cached keyed by `search:v2:{q}:{category}:{period}:{region}`. Pagination pages bypass cache (pageToken is ephemeral).

### Why we are requesting a quota increase

With traffic growth, the default 10,000 units/day translates to roughly **~80 user searches per day** before the cron budget is exhausted — far below expected demand. A quota increase would let us serve more users without aggressive rate limiting or degrading UX via forced caching.

---

## 5. Daily Cron Job — `/api/cron/collect`

**Source:** `src/lib/cron/collector.ts`, `src/app/api/cron/collect/route.ts`
**Schedule:** `0 18 * * *` UTC (03:00 KST), via Vercel Cron (`vercel.json`).
**Auth:** Bearer token check against `CRON_SECRET` (prevents unauthorized invocation).

**Execution (~1,020 quota units total):**
1. Iterates through 10 fixed Korean-language seed keywords: 먹방 (mukbang), 코딩 (coding), 여행 (travel), K-POP, 게임 (gaming), 뷰티 (beauty), 운동 (exercise), 브이로그 (vlog), 주식 (stocks), 요리 (cooking).
2. For each keyword: `search.list` + `videos.list` + `channels.list` = 102 units.
3. Filters out: suspected ads (engagement <0.3%), channels <100 subs, videos <500 views, channels <3 videos (noise).
4. Upserts surviving videos (Outlier Score ≥20) into Postgres.
5. Auto-cleans videos not refreshed in >90 days (see `/api/cron/cleanup`).

---

## 6. Content & Safety Filtering

**Source:** `src/lib/scoring.ts` → `isSuspectedAd()`

```
isSuspectedAd(views, likes, comments) =
    views ≥ 1000 AND
    ((likes + comments × 2) / views) × 100 < 0.3
```

Videos matching this pattern (high views, near-zero organic engagement) are flagged as likely promoted/ad content and excluded from both live search results and cron-collected data. This keeps the curated feed focused on organic viral content.

Additional baseline filters (both live and cron):
- Subscriber count < 100 → excluded (noise / empty channels)
- View count < 500 → excluded

---

## 7. Outlier Score Algorithm

**Source:** `src/lib/scoring.ts` → `calculateOutlierScore()`

```
avgViewsPerVideo    = channelTotalViews / channelVideoCount
outlierRatio        = views / avgViewsPerVideo

likeRate            = likes / views
commentRate         = comments / views
engagementMultiplier = ln(1 + likeRate × 15) + ln(1 + commentRate × 30)
                     (log scale suppresses extremes; typical range 0–1.5)

recencyBonus:
    daysOld ≤ 7    → 1.30
    daysOld ≤ 30   → 1.15
    daysOld ≤ 90   → 1.05
    daysOld > 365  → 0.85
    else           → 1.00

channelBonus (small-channel discovery boost):
    subs < 1,000     → 1.30
    subs < 10,000    → 1.15
    subs < 100,000   → 1.05
    subs ≥ 100,000   → 1.00

rawScore  = outlierRatio × (1 + engagementMultiplier) × recencyBonus × channelBonus
finalScore = round(rawScore × 10) / 10
```

**Example:** a 3-day-old video with 500k views on a 10k-subscriber channel whose average video gets 10k views:
- outlierRatio = 500,000 / 10,000 = 50
- engagement (10% likes, 1% comments) → ~ln(2.5) + ln(1.3) ≈ 1.17
- recencyBonus = 1.30
- channelBonus = 1.05
- Score ≈ 50 × 2.17 × 1.30 × 1.05 ≈ **148.1** → "MEGA" badge

---

## 8. Data Storage & Privacy

**Stored in PostgreSQL (Supabase):**

| Table | Fields | Retention |
|---|---|---|
| `Channel` | YouTube channel ID, title, thumbnail URL, subscriberCount, videoCount, totalViews, lastFetchedAt | Orphaned rows auto-cleaned |
| `Video` | YouTube video ID, title, thumbnail URL, channelId, publishedAt, viewCount, likeCount, commentCount, duration, categoryId, tags, outlierScore, outlierBadge, engagementGrade, engagementRate | Auto-deleted after 90 days without refresh |

**Ephemeral (Redis only):**
- Daily quota counters (TTL 25h)
- Search result cache (TTL 1h)

**Not stored at all:** any user information. The app has **no user accounts, no login, no cookies carrying identity**. Favorites are stored client-side in `localStorage` only — never sent to our backend.

---

## 9. Attribution & Compliance

- **Footer on every page:** *"© 2026 DdeoksangHunter · Not an official YouTube partner · All videos are owned by YouTube"*
- **Every "Watch" link** points back to the canonical YouTube URL (`https://www.youtube.com/watch?v={videoId}`)
- **Terms of Service page** (`/terms`) explicitly acknowledges: YouTube API Services Terms, the public-metadata nature of displayed data, and YouTube's ownership of the underlying content.
- **Privacy page** (`/privacy`) clarifies we collect no personal data.
- **robots.txt / sitemap.xml** properly configured; SEO keywords include YouTube but never imply official endorsement.

---

## 10. Reviewer Checklist

| Requirement | Where to verify |
|---|---|
| API usage is public metadata only | §2, §3 Step 3 |
| No PII collected | §8 |
| Quota tracked & budgeted | §4 |
| Scheduled jobs have quota ceilings | §5 |
| Algorithms are transparent/deterministic | §2 (Step 2) + §7 |
| Ad/promotional content excluded | §6 |
| Clear YouTube attribution | §9 |
| Traffic back to YouTube | §3 Step 4 ("Watch on YouTube") |

---

## Appendix A — Key source files

```
src/lib/youtube/service.ts      // YouTube API orchestration (search → videos → channels)
src/lib/youtube/api.ts          // thin fetch wrapper with key rotation
src/lib/scoring.ts              // Outlier Score + Engagement Rate + isSuspectedAd
src/lib/redis.ts                // Quota tracking + cache
src/lib/cron/collector.ts       // Daily keyword collection
src/app/api/videos/search/route.ts   // Live search endpoint
src/app/api/videos/curated/route.ts  // DB-only curated feed endpoint
src/app/api/cron/collect/route.ts    // Cron invocation target
prisma/schema.prisma            // Channel + Video tables (no user tables)
```
