import type { Video, Channel, SearchParams, SearchResult } from "@/types";
import { youtubeGet, QuotaExceededError } from "./client";
import type {
  YouTubeSearchResponse,
  YouTubeVideoResponse,
  YouTubeChannelResponse,
  YouTubeThumbnails,
} from "./types";
import {
  calculateOutlierScore,
  getOutlierBadge,
  calculateEngagementRate,
  getEngagementGrade,
  isSuspectedAd,
} from "@/lib/scoring";
import { parseDuration } from "@/lib/format";
import { calculateViewsPerDay, calculateSubscriberRatio } from "@/lib/metrics";
import {
  BASELINE_MAX_CHANNELS,
  BASELINE_QUOTA_PER_CHANNEL,
  computeBaseline,
  deriveUploadsPlaylistId,
  loadChannelUploads,
  pickBaselineChannels,
} from "./baseline";
import { withCache, getRemainingQuota } from "@/lib/redis";
import { REGION_OPTIONS } from "@/lib/constants";

// search.list(100) + videos.list(1) + channels.list(1).
// Channel baselines (2 units each) are optional on top of this and only spent
// from whatever quota remains after it.
const SEARCH_QUOTA_COST = 102;

/** Pick the best available thumbnail, or `fallback` if none exist. */
function pickThumbnail(
  thumbnails: YouTubeThumbnails | undefined,
  fallback = ""
): string {
  return (
    thumbnails?.maxres?.url ||
    thumbnails?.standard?.url ||
    thumbnails?.high?.url ||
    thumbnails?.medium?.url ||
    thumbnails?.default?.url ||
    fallback
  );
}

function getPeriodDate(period: string): string | undefined {
  const days: Record<string, number> = {
    "7d": 7,
    "30d": 30,
    "90d": 90,
    "365d": 365,
  };
  const d = days[period];
  if (!d) return undefined;
  return new Date(Date.now() - d * 86400000).toISOString();
}

export async function searchVideos(
  params: SearchParams,
  pageToken?: string
): Promise<SearchResult> {
  const region = params.region || "KR";

  // Core fetch logic (shared between cached first page and uncached next pages)
  const fetchVideos = async (): Promise<SearchResult> => {
    // Pre-check quota before spending units. Cache hits skip this entirely.
    const remaining = await getRemainingQuota();
    if (remaining < SEARCH_QUOTA_COST) {
      throw new QuotaExceededError(
        `Remaining quota ${remaining} below per-search cost ${SEARCH_QUOTA_COST}`
      );
    }

    // 1. Search for videos — use 'relevance' order for diverse results
    //    'viewCount' heavily favors shorts; 'relevance' gives a mix
    const regionConfig = REGION_OPTIONS.find((r) => r.value === region);
    const searchParams: Record<string, string> = {
      part: "snippet",
      type: "video",
      maxResults: "50",
    };

    // Pass pageToken for subsequent pages
    if (pageToken) {
      searchParams.pageToken = pageToken;
    }

    // Apply region/language (skip for GLOBAL)
    if (region !== "GLOBAL") {
      searchParams.regionCode = region;
      if (regionConfig?.lang) {
        searchParams.relevanceLanguage = regionConfig.lang;
      }
    }

    // Default empty-query keywords per language
    const defaultQueries: Record<string, string> = {
      ko: "한국 영상 | vlog | 리뷰 | 일상",
      en: "trending | review | vlog | daily",
      ja: "日本 動画 | vlog | レビュー | 日常",
      zh: "影片 | vlog | 評測 | 日常",
      vi: "video | vlog | review | cuộc sống",
      th: "วิดีโอ | vlog | รีวิว | ชีวิตประจำวัน",
      pt: "vídeo | vlog | review | rotina",
    };

    if (params.q) {
      searchParams.q = params.q;
      searchParams.order = "relevance";
    } else {
      const lang = regionConfig?.lang || "en";
      searchParams.q = defaultQueries[lang] || defaultQueries.en;
      searchParams.order = "date";
    }

    if (params.category && params.category !== "all") {
      searchParams.videoCategoryId = params.category;
    }

    const publishedAfter = getPeriodDate(params.period);
    if (publishedAfter) {
      searchParams.publishedAfter = publishedAfter;
    }

    const searchResult = await youtubeGet<YouTubeSearchResponse>(
      "search",
      searchParams
    );

    const videoIds = searchResult.items
      .map((item) => item.id.videoId)
      .filter(Boolean);

    if (videoIds.length === 0) {
      return { videos: [], totalCount: 0, hasMore: false, nextPageToken: undefined };
    }

    // 2. Get video details (1 quota unit)
    const videoResult = await youtubeGet<YouTubeVideoResponse>("videos", {
      part: "snippet,statistics,contentDetails",
      id: videoIds.join(","),
    });

    // 3. Get unique channel info (1 quota unit)
    const channelIds = Array.from(
      new Set(videoResult.items.map((v) => v.snippet.channelId))
    );

    const channelResult = await youtubeGet<YouTubeChannelResponse>("channels", {
      part: "snippet,statistics,contentDetails",
      id: channelIds.join(","),
    });

    // 4. Build channel map (+ each channel's uploads playlist for baselines)
    const channelMap = new Map<string, Channel>();
    const uploadsPlaylists = new Map<string, string>();
    for (const ch of channelResult.items) {
      channelMap.set(ch.id, {
        id: ch.id,
        title: ch.snippet.title,
        thumbnailUrl: pickThumbnail(ch.snippet.thumbnails),
        subscriberCount: parseInt(ch.statistics.subscriberCount) || 0,
        videoCount: parseInt(ch.statistics.videoCount) || 0,
        totalViews: parseInt(ch.statistics.viewCount) || 0,
      });
      const uploads =
        ch.contentDetails?.relatedPlaylists?.uploads ?? deriveUploadsPlaylistId(ch.id);
      if (uploads) uploadsPlaylists.set(ch.id, uploads);
    }

    // 5. Parse the videos we can score
    const parsed = videoResult.items.flatMap((v) => {
      const channel = channelMap.get(v.snippet.channelId);
      if (!channel || channel.videoCount < 3) return [];
      return [
        {
          v,
          channel,
          viewCount: parseInt(v.statistics.viewCount) || 0,
          likeCount: parseInt(v.statistics.likeCount) || 0,
          commentCount: parseInt(v.statistics.commentCount) || 0,
          durationSeconds: parseDuration(v.contentDetails?.duration),
        },
      ];
    });

    // 6. Channel baselines: median of recent uploads (cached; best-effort).
    //    Spend only quota left over after the search itself.
    const baselineBudget = Math.floor(
      Math.max(0, remaining - SEARCH_QUOTA_COST) / BASELINE_QUOTA_PER_CHANNEL
    );
    const uploadsByChannel = await loadChannelUploads(
      pickBaselineChannels(
        parsed.map((p) => ({
          channelId: p.channel.id,
          naiveRatio: p.viewCount / Math.max(1, p.channel.totalViews / p.channel.videoCount),
        })),
        uploadsPlaylists,
        Math.min(BASELINE_MAX_CHANNELS, baselineBudget)
      )
    );

    // 7. Build video list with scores
    const now = Date.now();
    const videos: Video[] = parsed.map(
      ({ v, channel, viewCount, likeCount, commentCount, durationSeconds }) => {
        const uploads = uploadsByChannel.get(channel.id);
        const baseline = uploads
          ? computeBaseline(uploads, { id: v.id, durationSeconds }, now)
          : null;
        const meanViews = channel.totalViews / channel.videoCount;

        const outlierScore = calculateOutlierScore(
          viewCount,
          channel.totalViews,
          channel.videoCount,
          likeCount,
          commentCount,
          channel.subscriberCount,
          v.snippet.publishedAt,
          baseline?.views
        );
        const engRate = calculateEngagementRate(viewCount, likeCount, commentCount);

        return {
          id: v.id,
          title: v.snippet.title,
          thumbnailUrl: pickThumbnail(
            v.snippet.thumbnails,
            `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`
          ),
          channelId: v.snippet.channelId,
          channel,
          publishedAt: v.snippet.publishedAt,
          viewCount,
          likeCount,
          commentCount,
          duration: v.contentDetails?.duration || "PT0S",
          durationSeconds,
          categoryId: v.snippet.categoryId,
          tags: v.snippet.tags || [],
          description: v.snippet.description,
          outlierScore,
          outlierBadge: getOutlierBadge(outlierScore),
          engagementGrade: getEngagementGrade(engRate),
          engagementRate: engRate,
          isSuspectedAd: isSuspectedAd(viewCount, likeCount, commentCount),
          viewsPerDay: calculateViewsPerDay(viewCount, v.snippet.publishedAt, now),
          subscriberRatio: calculateSubscriberRatio(viewCount, channel.subscriberCount),
          baselineViews: baseline ? baseline.views : meanViews,
          baselineSource: baseline ? "median" : "mean",
          baselineSampleSize: baseline?.sampleSize,
        } as Video;
      }
    );

    // 8. Sort by outlier score (client will re-sort as needed)
    videos.sort((a, b) => b.outlierScore - a.outlierScore);

    // 9. Return all results with nextPageToken for "load more from API"
    return {
      videos,
      totalCount: videos.length,
      hasMore: !!searchResult.nextPageToken,
      nextPageToken: searchResult.nextPageToken,
    };
  };

  // First page: cache for 1 hour. Subsequent pages: no cache (token is ephemeral)
  if (pageToken) {
    return fetchVideos();
  }

  const cacheKey = `search:v3:${params.q}:${params.category}:${params.period}:${region}`;
  return withCache(cacheKey, 3600, fetchVideos);
}

