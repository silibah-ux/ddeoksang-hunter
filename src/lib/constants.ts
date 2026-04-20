import type { OutlierBadge, EngagementGrade, SortOption, SubscriberRange, PeriodOption, DurationOption, RegionOption } from "@/types";

export const OUTLIER_BADGES: Record<
  OutlierBadge,
  { min: number; label: string; color: string; bgClass: string }
> = {
  MEGA: { min: 100, label: "MEGA", color: "#FF2D55", bgClass: "bg-gradient-to-r from-[#FF2D55] to-[#FF9500]" },
  HIGH: { min: 50, label: "HIGH", color: "#FF9500", bgClass: "bg-[#FF9500]" },
  GOOD: { min: 25, label: "GOOD", color: "#34C759", bgClass: "bg-[#34C759]" },
  AVG:  { min: 0,  label: "AVG",  color: "#5856D6", bgClass: "bg-[#5856D6]/60" },
};

export const ENGAGEMENT_GRADES: Record<
  EngagementGrade,
  { min: number; label: string; color: string }
> = {
  S:    { min: 15, label: "S",  color: "#FFD700" },
  "A+": { min: 10, label: "A+", color: "#34C759" },
  A:    { min: 5,  label: "A",  color: "#34C759" },
  B:    { min: 2,  label: "B",  color: "#007AFF" },
  C:    { min: 0,  label: "C",  color: "rgba(255,255,255,0.25)" },
};

export const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "20", label: "Gaming" },
  { id: "10", label: "Music" },
  { id: "24", label: "Entertainment" },
  { id: "27", label: "Education" },
  { id: "28", label: "Tech" },
  { id: "17", label: "Sports" },
  { id: "25", label: "News" },
  { id: "23", label: "Comedy" },
  { id: "26", label: "How-to" },
  { id: "22", label: "Vlog" },
  { id: "1", label: "Film" },
] as const;

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "outlier", label: "Outlier Score" },
  { value: "views", label: "Views" },
  { value: "engagement", label: "Engagement" },
  { value: "recent", label: "Recent" },
];

export const SUBSCRIBER_RANGES: { value: SubscriberRange; label: string }[] = [
  { value: "any", label: "Any" },
  { value: "0-5K", label: "~ 5K" },
  { value: "0-10K", label: "~ 1만" },
  { value: "0-50K", label: "~ 5만" },
  { value: "0-100K", label: "~ 10만" },
  { value: "0-1K", label: "< 1K" },
  { value: "1K-10K", label: "1K ~ 10K" },
  { value: "10K-100K", label: "10K ~ 100K" },
  { value: "100K-1M", label: "100K ~ 1M" },
  { value: "1M+", label: "1M+" },
];

export const PERIOD_OPTIONS: { value: PeriodOption; label: string }[] = [
  { value: "7d", label: "7 Days" },
  { value: "30d", label: "30 Days" },
  { value: "90d", label: "90 Days" },
  { value: "365d", label: "1 Year" },
  { value: "all", label: "All" },
];

export const DURATION_OPTIONS: { value: DurationOption; label: string }[] = [
  { value: "any", label: "Any" },
  { value: "no-shorts", label: "No Shorts" },
  { value: "shorts", label: "Shorts Only" },
  { value: "short", label: "< 8 min" },
  { value: "medium", label: "8~20 min" },
  { value: "long", label: "20+ min" },
];

export const REGION_OPTIONS: { value: RegionOption; label: string; flag: string; lang: string }[] = [
  { value: "KR", label: "한국", flag: "🇰🇷", lang: "ko" },
  { value: "US", label: "미국", flag: "🇺🇸", lang: "en" },
  { value: "JP", label: "일본", flag: "🇯🇵", lang: "ja" },
  { value: "TW", label: "대만", flag: "🇹🇼", lang: "zh" },
  { value: "VN", label: "베트남", flag: "🇻🇳", lang: "vi" },
  { value: "TH", label: "태국", flag: "🇹🇭", lang: "th" },
  { value: "GB", label: "영국", flag: "🇬🇧", lang: "en" },
  { value: "BR", label: "브라질", flag: "🇧🇷", lang: "pt" },
  { value: "GLOBAL", label: "글로벌", flag: "🌏", lang: "" },
];

export const ITEMS_PER_PAGE = 12;

// Noise filter: exclude meaningless channels/videos
export const MIN_SUBSCRIBER_COUNT = 100;
export const MIN_VIEW_COUNT = 500;

// Ad/promoted video detection threshold
// Videos with extremely low engagement relative to views are likely promoted
export const AD_SUSPECT_ENGAGEMENT_THRESHOLD = 0.3; // < 0.3% engagement rate
