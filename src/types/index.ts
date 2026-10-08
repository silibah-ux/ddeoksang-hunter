export interface Channel {
  id: string;
  title: string;
  thumbnailUrl: string;
  subscriberCount: number;
  videoCount: number;
  totalViews: number;
  updatedAt?: string;
}

export type OutlierBadge = "MEGA" | "HIGH" | "GOOD" | "AVG";
export type EngagementGrade = "S" | "A+" | "A" | "B" | "C";

export interface Video {
  id: string;
  title: string;
  thumbnailUrl: string;
  channelId: string;
  channel: Channel;
  publishedAt: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  duration: string; // ISO 8601 "PT12M34S"
  durationSeconds: number;
  categoryId: string;
  tags: string[];
  description: string;
  outlierScore: number;
  outlierBadge: OutlierBadge;
  engagementGrade: EngagementGrade;
  engagementRate: number;
  isSuspectedAd: boolean; // low engagement relative to views

  // Optional derived metrics. Live search fills these; videos loaded from the
  // curated DB or old favorites derive them via lib/metrics.ts instead.
  viewsPerDay?: number; // viewCount / age in days (min 1 day)
  subscriberRatio?: number; // viewCount / channel subscribers
  baselineViews?: number; // channel baseline the outlier score was computed against
  baselineSource?: BaselineSource;
  baselineSampleSize?: number; // number of recent videos behind a "median" baseline
}

/** "median": recent-upload median of comparable videos. "mean": whole-channel average fallback. */
export type BaselineSource = "median" | "mean";

export type SortOption =
  | "outlier"
  | "views"
  | "engagement"
  | "recent"
  | "velocity" // views per day
  | "subRatio"; // views / subscribers

export type SubscriberRange =
  | "any"
  | "0-5K"     // 5천 이하
  | "0-10K"    // 1만 이하
  | "0-50K"    // 5만 이하
  | "0-100K"   // 10만 이하
  | "0-1K"
  | "1K-10K"
  | "10K-100K"
  | "100K-1M"
  | "1M+";

export type PeriodOption =
  | "7d"
  | "30d"
  | "90d"
  | "365d"
  | "all";

export type DurationOption =
  | "any"
  | "no-shorts" // >= 60s (쇼츠 제외)
  | "shorts"    // < 60s
  | "short"     // 60s ~ 480s
  | "medium"    // 480s ~ 1200s
  | "long";     // > 1200s

export type RegionOption =
  | "KR"   // 한국
  | "US"   // 미국
  | "JP"   // 일본
  | "TW"   // 대만
  | "VN"   // 베트남
  | "TH"   // 태국
  | "GB"   // 영국
  | "BR"   // 브라질
  | "GLOBAL"; // 글로벌 (제한 없음)

export interface SearchParams {
  q: string;
  category: string;
  sort: SortOption;
  minScore: number;
  subRange: SubscriberRange;
  period: PeriodOption;
  duration: DurationOption;
  region: RegionOption;
  page: number;
}

export interface SearchResult {
  videos: Video[];
  totalCount: number;
  hasMore: boolean;
  nextPageToken?: string;
}
