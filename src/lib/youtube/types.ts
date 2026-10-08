// YouTube Data API v3 response types

// Not every size is present (e.g. videos still processing may only have "default").
export interface YouTubeThumbnails {
  maxres?: { url: string };
  standard?: { url: string };
  high?: { url: string };
  medium?: { url: string };
  default?: { url: string };
}

export interface YouTubeSearchResponse {
  items: YouTubeSearchItem[];
  pageInfo: { totalResults: number; resultsPerPage: number };
  nextPageToken?: string;
}

export interface YouTubeSearchItem {
  id: { videoId: string };
  snippet: {
    title: string;
    channelId: string;
    channelTitle: string;
    publishedAt: string;
    thumbnails?: YouTubeThumbnails;
  };
}

export interface YouTubeVideoResponse {
  items: YouTubeVideoItem[];
}

export interface YouTubeVideoItem {
  id: string;
  snippet: {
    title: string;
    channelId: string;
    channelTitle: string;
    publishedAt: string;
    description: string;
    categoryId: string;
    tags?: string[];
    thumbnails?: YouTubeThumbnails;
  };
  statistics: {
    viewCount: string;
    likeCount: string;
    commentCount: string;
  };
  contentDetails: {
    duration: string; // ISO 8601
  };
}

export interface YouTubeChannelResponse {
  items: YouTubeChannelItem[];
}

export interface YouTubeChannelItem {
  id: string;
  snippet: {
    title: string;
    thumbnails?: YouTubeThumbnails;
  };
  statistics: {
    subscriberCount: string;
    videoCount: string;
    viewCount: string;
  };
}
