# YouTube Data API v3 — Compliance Walkthrough

**Project:** 떡상헌터 (*DdeoksangHunter* / OutlierScope)
**Public URL:** https://ddeoksang-hunter.vercel.app
**Repository:** https://github.com/silibah-ux/ddeoksang-hunter
**Contact:** silibah@gmail.com
**Last updated:** 2026-04-23

> This document is a direct response to the YouTube API Services team's compliance-review request. The production user interface is **in Korean** because the service targets Korean content creators; every Korean UI element shown in screenshots is translated to English beneath the image. Sample API requests, responses, UI-field mappings, and the Outlier-Score math are included so the reviewer can evaluate the full chain from API call to rendered result.

## Table of Contents

1. What the App Does
2. YouTube API Endpoints Used
3. Sample API Request / Response (redacted)
4. End-to-End User Flow (screenshots + translations)
5. API Field → UI Element Mapping
6. Quota Management & Why We Are Requesting an Increase
7. Daily Cron Job (automatic collection)
8. Content & Safety Filtering
9. Outlier Score Algorithm (with worked example)
10. Rate Limiting & Abuse Prevention
11. Data Storage & Privacy
12. Attribution & ToS / Privacy-Policy Compliance
13. Reviewer Checklist
14. Appendix — Key source files

---

## 1. What the App Does (one paragraph)

DdeoksangHunter helps Korean content creators and media teams discover *outlier videos* — videos whose view counts dramatically exceed their channel's normal average. The user enters a keyword; the app calls YouTube Data API v3 to fetch **only public** video and channel metadata, computes an "Outlier Score" (view-ratio vs. channel average, weighted by likes + comments with recency and channel-size adjustments), and renders a sortable grid of results. A small daily cron job pre-collects ten fixed seed keywords into a database so users can browse a curated "Today's Outliers" feed without spending API quota. The app has **no user authentication, no PII collection, no storage of user behavior**, and touches **only public** YouTube metadata.

---

## 2. YouTube API Endpoints Used

| Endpoint | Purpose | `part` requested | Quota cost | Trigger |
|---|---|---|---|---|
| `search.list` | Resolve keyword → list of video IDs | `snippet` | **100** | Per user search + per cron keyword |
| `videos.list` | Pull statistics / duration for those IDs | `snippet,statistics,contentDetails` | **1** | Once per search, batched up to 50 IDs |
| `channels.list` | Pull subscribers / totalViews / videoCount | `snippet,statistics` | **1** | Once per search, deduplicated by channel ID |

**Typical quota per user search:** `100 + 1 + 1 = 102 units`.
**Source:** `src/lib/youtube/service.ts`, `src/lib/youtube/client.ts`.

The three endpoints together return only what YouTube itself exposes publicly on youtube.com. We never call analytics, liveStreaming, members, or any endpoint that requires OAuth.

---

## 3. Sample API Request / Response (redacted)

### 3a. `search.list` — resolve keyword

```
GET https://www.googleapis.com/youtube/v3/search
  ?part=snippet
  &type=video
  &q=K-POP
  &maxResults=50
  &regionCode=KR
  &relevanceLanguage=ko
  &order=relevance
  &publishedAfter=2026-03-24T00:00:00.000Z     ← optional, when a date filter is active
  &key=<YOUTUBE_API_KEY>
```

Sample response (truncated, field names are YouTube's):

```json
{
  "kind": "youtube#searchListResponse",
  "nextPageToken": "CDIQAA",
  "items": [
    {
      "id": { "kind": "youtube#video", "videoId": "abc123xyz" },
      "snippet": {
        "publishedAt": "2026-04-18T09:12:00Z",
        "channelId": "UCxxxxxx",
        "title": "K-POP DEMON HUNTERS PLAYLIST OST",
        "thumbnails": { "high": { "url": "https://i.ytimg.com/..." } },
        "channelTitle": "..."
      }
    }
  ]
}
```

### 3b. `videos.list` — get per-video stats

```
GET https://www.googleapis.com/youtube/v3/videos
  ?part=snippet,statistics,contentDetails
  &id=abc123xyz,def456uvw,...   (up to 50 IDs, comma-separated)
  &key=<YOUTUBE_API_KEY>
```

Response fields we use: `id`, `snippet.title`, `snippet.thumbnails.*`, `snippet.publishedAt`, `snippet.channelId`, `snippet.categoryId`, `snippet.tags`, `snippet.description`, `statistics.viewCount`, `statistics.likeCount`, `statistics.commentCount`, `contentDetails.duration`.

### 3c. `channels.list` — channel context

```
GET https://www.googleapis.com/youtube/v3/channels
  ?part=snippet,statistics
  &id=UCxxxxxx,UCyyyyyy,...     (deduplicated channel IDs)
  &key=<YOUTUBE_API_KEY>
```

Response fields we use: `id`, `snippet.title`, `snippet.thumbnails.*`, `statistics.subscriberCount`, `statistics.videoCount`, `statistics.viewCount`.

**No field that is not publicly accessible on youtube.com is ever requested or stored.**

---

## 4. End-to-End User Flow (screenshots + English translations)

Every UI element shown below is translated from Korean to English in the table that follows each screenshot.

### Step 1 — Home screen (no API call yet)

![Home screen](screenshots/01-home-search.png)

| Korean UI element | English translation |
|---|---|
| 떡상헌터 (logo) | *DdeoksangHunter* — "Outlier Hunter" |
| 탐색 / 큐레이션 / 즐겨찾기 | Discover / Curated / Favorites (nav tabs) |
| 떡상 영상을 사냥하세요 🎯 | "Hunt outlier videos" (hero headline) |
| 채널 규모 대비 폭발한 영상을 찾아드립니다 … | "We find videos that exploded relative to the channel's size" |
| 키워드 입력 후 Enter | "Enter a keyword and press Enter" (search placeholder) |
| 전체 / 게임 / 음악 / … / 영화 | Category chips: All, Gaming, Music, Entertainment, Education, Tech, Sports, News, Comedy, How-to, Vlog, Film (these map to YouTube category IDs: 20, 10, 24, 27, 28, 17, 25, 23, 26, 22, 1) |
| 🇰🇷 한국 | Region: South Korea |
| 떡상 점수 | Sort: Outlier Score |
| 모든 날짜 | Date range: All |
| 숏츠 제외 | Duration: Exclude Shorts |
| 초기화 | Reset filters |
| 최소 점수 / 최소 구독 / 최대 구독 | Minimum Score / Minimum Subscribers / Maximum Subscribers (sliders) |
| 점수 계산 방식 | "How the score is calculated" (expandable panel — see Step 2) |

**No YouTube API calls happen on this screen** — it is a pure client-side form.

---

### Step 2 — Outlier Score transparency panel

![Score formula explanation](screenshots/02-score-formula-panel.png)

The user can click **"점수 계산 방식"** (How the score is calculated) to see exactly how the algorithm works. Full translation:

| Korean text | English translation |
|---|---|
| 떡상 점수 | **Outlier Score** |
| 채널 평균 조회수 대비 해당 영상의 성과 배수. 좋아요와 댓글이 높을수록 보정 점수가 올라감. 댓글은 좋아요보다 2배 가중치. | "The multiple by which this video's view count exceeds the channel's average. Likes and comments act as multipliers — comments weighted 2× vs. likes." |
| MEGA 100x+ / HIGH 50x+ / GOOD 25x+ / AVG <25x | Score badges (megahit / high / good / average) |
| 참여율 | **Engagement Rate** |
| 시청자 반응도. (좋아요 + 댓글×2) / 조회수. 광고 영상은 조회수 대비 참여율이 0.3% 미만으로 자동 제외됨. | "Viewer-engagement rate = (likes + comments×2) / views. Suspected ad/promoted videos are auto-excluded when engagement falls below 0.3%." |
| S 15%+ / A+ 10%+ / A 5%+ / B 2%+ / C <2% | Engagement grades |
| 자동 제외: 구독자 100명 미만 · 조회수 500 미만 · 참여율 0.3% 미만 (광고 의심) | "Auto-excluded: channels < 100 subscribers · videos < 500 views · engagement rate < 0.3% (suspected ads)" |

The formula is fully deterministic and runs on public metrics only (see §9 for the math).

---

### Step 3 — Search results (real YouTube API call)

![Search results for "K-POP"](screenshots/03-search-results-kpop.png)

User entered *"K-POP"* and pressed Enter. This triggered the three API calls described in §3 (real production YouTube API — the thumbnails shown are the actual videos returned). Card elements:

| Korean UI | English translation |
|---|---|
| 떡상 22개 포착 | "22 outliers detected" (count) |
| (50개 중 필터링) | "(filtered from 50)" |
| MEGA / HIGH / GOOD / AVG | Outlier badge |
| 구독자 N | Subscriber count |
| 숏츠 | "Shorts" badge (appears on videos < 60s) |
| 롱폼 | "Long-form" badge (appears on videos ≥ 20min) |

Thumbnails, titles, view/like/comment counts, channel names, publish dates, and tags shown on the cards are **all direct values from the YouTube API response** (see §5 for the field-by-field mapping).

---

### Step 4 — Video detail modal

![Video detail modal](screenshots/04-video-detail-modal.png)

Clicking a card opens a detail view. Translation:

| Korean UI | English translation |
|---|---|
| YouTube에서 보기 | **"Watch on YouTube"** — direct link to `https://www.youtube.com/watch?v={videoId}`, opens in new tab |
| 조회수 / 좋아요 / 댓글 | Views / Likes / Comments (stat tiles) |
| 떡상 분석 | **"Outlier Analysis"** |
| 영상당 평균 조회수 | "Average views per video" (channel baseline) |
| 조회수 / 구독자 | "Views / Subscribers" ratio |
| 떡상 점수 | Outlier Score (with badge) |
| 참여율 | Engagement Rate (with grade) |
| 0x / 25x / 50x / 100x+ | Progress-bar tick labels |

**No additional YouTube API calls are made when opening the modal** — the data is already in the search-result payload. Clicking "Watch on YouTube" sends the user to the canonical YouTube page — we never attempt to host or embed the video on our domain.

---

### Step 5 — Curated feed (`/curated`, zero API cost to the user)

![Curated feed](screenshots/05-curated-feed.png) *(production screenshot with real cron-collected YouTube thumbnails)*

Translation of this page:

| Korean UI | English translation |
|---|---|
| 오늘의 떡상 🔥 | **"Today's Outliers"** (page heading) |
| 매일 자동 수집되는 고품질 떡상 영상 모음 | "Automatically collected daily — a curated outlier feed" |
| 떡상 점수 (sort dropdown) | Sort by: Outlier Score |
| 점수 30+ | Filter: Score ≥ 30 |
| N개 수집됨 | "N collected" |

**This page queries our own PostgreSQL database — it makes zero YouTube API calls.** It is populated by the daily cron job described in §7.

---

## 5. API Field → UI Element Mapping

This table shows exactly which YouTube response fields drive which UI elements. There is no transformation other than formatting (e.g. 1000 → "1K") and our score computation.

| UI element | YouTube API field |
|---|---|
| Video title | `videos.list → items[].snippet.title` |
| Thumbnail | `videos.list → items[].snippet.thumbnails.maxres.url` (fallback: `high.url`) |
| Publish date | `videos.list → items[].snippet.publishedAt` |
| Views | `videos.list → items[].statistics.viewCount` |
| Likes | `videos.list → items[].statistics.likeCount` |
| Comments | `videos.list → items[].statistics.commentCount` |
| Duration (displayed as mm:ss) | `videos.list → items[].contentDetails.duration` (parsed from ISO 8601) |
| Tags (displayed as `#tag` pills in detail modal) | `videos.list → items[].snippet.tags` |
| Category (used only for server-side filtering, not displayed) | `videos.list → items[].snippet.categoryId` |
| Channel title | `channels.list → items[].snippet.title` |
| Channel thumbnail | `channels.list → items[].snippet.thumbnails.default.url` |
| Subscriber count | `channels.list → items[].statistics.subscriberCount` |
| Total channel views | `channels.list → items[].statistics.viewCount` |
| Total channel video count | `channels.list → items[].statistics.videoCount` |
| "Watch on YouTube" link | `https://www.youtube.com/watch?v={id}` (id from `videos.list`) |
| Outlier Score | Derived (see §9) from views + channel totalViews + videoCount + likes + comments + subscriberCount + publishedAt |
| Engagement Rate | Derived: `(likes + comments×2) / views` |
| Outlier badge & engagement grade | Derived from Score / Rate thresholds |

---

## 6. Quota Management & Why We Are Requesting an Increase

Source: `src/lib/redis.ts` — `trackQuotaUsage()`, `getRemainingQuota()`.

- **Assumed daily cap:** 10,000 units (default YouTube API quota).
- **Cron budget:** ≤ 1,020 units/day (10 keywords × 102 units) = ~10% of cap.
- **User-search budget:** remaining ~8,980 units/day → **~88 searches per day** before quota is exhausted.
- **Tracking:** every call to the `client.ts` wrapper increments a counter in Upstash Redis keyed `quota:YYYY-MM-DD` (TTL 25h). This is observational — we do not hard-block users based on the counter; when the actual API returns HTTP 403, we surface a friendly "quota exceeded" message to the user.
- **Backup key env var:** `src/lib/youtube/client.ts` has an optional one-retry path to `YOUTUBE_API_KEY_BACKUP` when the primary returns 403. This was added as a safety net during development; **we are happy to disable it if the reviewer prefers a single-key setup for evaluation.**
- **Caching (Redis, 1h TTL):** the first page of a user search is cached by `search:v2:{q}:{category}:{period}:{region}`. Pagination pages bypass cache because `pageToken` is server-side and ephemeral. The curated `/curated` page reads from Postgres and costs zero YouTube quota.

**Why we are requesting more quota:** traffic from Korean content-creator communities is growing, and the default 10k/day quota caps usable user-searches at ~88. A higher quota lets us serve more users without over-aggressive caching (which reduces freshness) or rate-limiting real users. We do not plan to expand the cron budget meaningfully — the increase is overwhelmingly for live user searches.

---

## 7. Daily Cron Job — `/api/cron/collect`

Sources: `src/lib/cron/collector.ts`, `src/app/api/cron/collect/route.ts`, `vercel.json`.
**Schedule:** `0 18 * * *` UTC (= 03:00 Korea Standard Time), via Vercel Cron.
**Auth:** Bearer check against `CRON_SECRET` — only Vercel's signed invocation (and our manual test using the same secret) can trigger it.

**Execution (budgeted to ~1,020 quota units):**

1. Iterate 10 fixed Korean seed keywords: 먹방 (mukbang), 코딩 (coding), 여행 (travel), K-POP, 게임 (gaming), 뷰티 (beauty), 운동 (exercise), 브이로그 (vlog), 주식 (stocks), 요리 (cooking).
2. For each keyword, in Korea region with a 30-day freshness window: `search.list` (100) + `videos.list` (1) + `channels.list` (1) = 102 units.
3. Filter out: suspected ads (`isSuspectedAd`), channels < 100 subscribers, channels < 3 published videos, videos < 500 views.
4. Upsert surviving videos (Outlier Score ≥ 20) into Postgres. `upsert` ensures no duplicate rows.
5. After collection, `cleanupOldData()` runs inline and deletes videos not refreshed in the last 90 days (plus orphaned channels). A manual endpoint `/api/cron/cleanup` is also available for ad-hoc cleanups but is not on a schedule.

**Vercel serverless timeout:** 60 s (Hobby plan limit) — the job fits well inside this ceiling.

---

## 8. Content & Safety Filtering

Source: `src/lib/scoring.ts` — `isSuspectedAd()`.

```
isSuspectedAd(views, likes, comments) =
    views >= 1000  AND
    ((likes + comments × 2) / views) × 100  <  0.3
```

Videos matching this pattern (high views + near-zero organic engagement) are flagged as likely promoted/ad content and excluded from both live search results and the curated feed. This keeps the feed focused on organic viral content.

Additional baseline filters applied at both live and cron paths:

- Subscriber count < 100 → excluded (empty / spam-like channels).
- View count < 500 → excluded.

We do **not** store or display anything beyond standard public metadata; there is no user-generated-content layer to moderate.

---

## 9. Outlier Score Algorithm (worked example)

Source: `src/lib/scoring.ts` — `calculateOutlierScore()`.

```
avgViewsPerVideo      = channelTotalViews / channelVideoCount
outlierRatio          = videoViewCount / avgViewsPerVideo

likeRate              = likes / views
commentRate           = comments / views
engagementMultiplier  = ln(1 + likeRate × 15) + ln(1 + commentRate × 30)
                        (log-scale suppresses extremes; typical range 0–1.5)

recencyBonus:
    daysOld ≤ 7     → 1.30
    daysOld ≤ 30    → 1.15
    daysOld ≤ 90    → 1.05
    daysOld > 365   → 0.85
    otherwise       → 1.00

channelBonus (small-channel discovery boost):
    subs < 1,000      → 1.30
    subs < 10,000     → 1.15
    subs < 100,000    → 1.05
    subs ≥ 100,000    → 1.00

rawScore   = outlierRatio × (1 + engagementMultiplier) × recencyBonus × channelBonus
finalScore = round(rawScore × 10) / 10
```

**Worked example** (using round numbers):
- A 3-day-old video on a 10,000-subscriber channel whose average video gets 10,000 views has just hit 500,000 views.
- `outlierRatio = 500,000 / 10,000 = 50`
- Engagement: 10% likes, 1% comments → `ln(1 + 1.5) + ln(1 + 0.3) ≈ 0.92 + 0.26 = 1.18`
- `recencyBonus = 1.30` (3 days old)
- `channelBonus = 1.05` (10K subs)
- `rawScore = 50 × 2.18 × 1.30 × 1.05 ≈ 148.8`
- Badge: **MEGA** (≥ 100).

**Badge thresholds:** MEGA ≥ 100 · HIGH 50–99 · GOOD 25–49 · AVG < 25.

---

## 10. Rate Limiting & Abuse Prevention

| Layer | Control |
|---|---|
| Input validation | Every request parameter (region, period, category, minScore, limit, offset) is validated server-side against an allow-list or numeric bounds. Invalid input → HTTP 400 with a safe error message. |
| Cron auth | `/api/cron/collect` refuses any request whose `Authorization: Bearer <...>` does not match `CRON_SECRET`. |
| Backend cache | First-page searches are cached 1h in Redis, so repeated identical queries cost 0 quota. |
| Platform | Vercel's edge network provides DDoS mitigation and IP-based anomaly detection for all incoming traffic. |
| HTTPS | All traffic is HTTPS-only with standard security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) — verified in production response headers. |
| No auth surface | The app has no login, so there is no credential-stuffing or session-hijacking attack surface. |

We do not currently throttle per-IP at the application layer; the combination of 1 h Redis cache and Vercel edge protection has been sufficient so far. If the reviewer expects explicit per-IP throttling as a precondition, we can add Upstash Ratelimit in front of `/api/videos/search` within a single deploy.

---

## 11. Data Storage & Privacy

**Stored in PostgreSQL (Supabase), via Prisma:**

| Table | Fields | Retention | User-specific? |
|---|---|---|---|
| `Channel` | YouTube channel ID, title, thumbnail URL, subscriberCount, videoCount, totalViews, lastFetchedAt | Orphaned rows auto-cleaned after their videos age out | No |
| `Video` | YouTube video ID, title, thumbnail URL, channelId, publishedAt, viewCount, likeCount, commentCount, duration, categoryId, tags, description, outlierScore, outlierBadge, engagementGrade, engagementRate, lastFetchedAt | Auto-deleted after 90 days without refresh | No |

**Ephemeral (Redis only):** daily quota counter (TTL 25h), search result cache (TTL 1h).

**Not stored anywhere:** user accounts, emails, logins, device fingerprints, favorites (favorites live in the user's browser `localStorage` only and are never transmitted to our backend).

**No Children's data:** per our Privacy Policy, the service is not targeted at users under 14 and does not knowingly collect their data.

---

## 12. Attribution & ToS / Privacy-Policy Compliance

Required by the YouTube API Services Terms of Service:

| Obligation | Where it is satisfied |
|---|---|
| Link to **YouTube Terms of Service** | `/terms` page (https://ddeoksang-hunter.vercel.app/terms), Article 6 "YouTube 데이터에 관한 사항" ("YouTube data provisions") |
| Link to **YouTube API Services Terms** | Same paragraph, adjacent link |
| Link to **Google Privacy Policy** | Same paragraph, adjacent link (added 2026-04-23 in response to this review) |
| Clear attribution that content belongs to YouTube / creators | Footer on every page: *"© 2026 DdeoksangHunter · Not an official YouTube partner · All videos are owned by YouTube"* |
| Always send viewers back to canonical YouTube URLs | "Watch on YouTube" button in the detail modal opens `https://www.youtube.com/watch?v={id}` (no embedded player, no scraping of full video payload) |
| Do not imply endorsement | Metadata/title never implies we are YouTube or a YouTube partner. "BETA" badge signals unofficial status. |

---

## 13. Reviewer Checklist

| Concern | Section / evidence |
|---|---|
| API usage is public metadata only | §2, §3, §5 |
| No PII collected or stored | §11 + `/privacy` page |
| Quota tracked & budgeted | §6 |
| Scheduled jobs have quota ceilings | §7 |
| Scoring algorithm is transparent & deterministic | §2 step 2 + §9 |
| Ad / promoted content excluded | §8 |
| Rate limiting / abuse prevention | §10 |
| Attribution back to YouTube | §12 |
| Traffic routed back to YouTube canonical URL | §4 step 4 |
| Privacy-policy / ToS links present | §12 + `/terms` page |

---

## 14. Appendix — Key source files

```
src/lib/youtube/service.ts          // YouTube API orchestration (search → videos → channels)
src/lib/youtube/client.ts           // fetch wrapper + key rotation on HTTP 403
src/lib/youtube/types.ts            // response type definitions (snippet / statistics / contentDetails)
src/lib/scoring.ts                  // Outlier Score, Engagement Rate, isSuspectedAd
src/lib/redis.ts                    // quota counter + search cache
src/lib/cron/collector.ts           // daily keyword collection
src/app/api/videos/search/route.ts  // live search endpoint (consumer of service.ts)
src/app/api/videos/curated/route.ts // curated endpoint (DB-only, no YouTube API)
src/app/api/cron/collect/route.ts   // Vercel Cron target
src/app/terms/page.tsx              // user-facing Terms page (ToS / Privacy links)
src/app/privacy/page.tsx            // user-facing Privacy Policy
prisma/schema.prisma                // Channel + Video tables (no user tables)
```

---

**If the reviewer would prefer a live screen-cast instead of this document + screenshots**, we can record one against the production URL (https://ddeoksang-hunter.vercel.app) on request. The document above reflects the same flow the screen-cast would show.
