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
  { id: "all", label: "전체", labelEn: "All" },
  { id: "20", label: "게임", labelEn: "Gaming" },
  { id: "10", label: "음악", labelEn: "Music" },
  { id: "24", label: "엔터테인먼트", labelEn: "Entertainment" },
  { id: "27", label: "교육", labelEn: "Education" },
  { id: "28", label: "기술/IT", labelEn: "Tech" },
  { id: "17", label: "스포츠", labelEn: "Sports" },
  { id: "25", label: "뉴스", labelEn: "News" },
  { id: "23", label: "코미디", labelEn: "Comedy" },
  { id: "26", label: "하우투", labelEn: "How-to" },
  { id: "22", label: "브이로그", labelEn: "Vlog" },
  { id: "1", label: "영화", labelEn: "Film" },
] as const;

export const SORT_OPTIONS: { value: SortOption; label: string; labelEn: string }[] = [
  { value: "outlier", label: "떡상 점수", labelEn: "Outlier score" },
  { value: "views", label: "조회수", labelEn: "Views" },
  { value: "engagement", label: "참여도", labelEn: "Engagement" },
  { value: "recent", label: "최신순", labelEn: "Newest" },
  { value: "velocity", label: "일평균 조회수", labelEn: "Views per day" },
  { value: "subRatio", label: "구독자 대비 조회수", labelEn: "Views / subscribers" },
];

export const SUBSCRIBER_RANGES: { value: SubscriberRange; label: string }[] = [
  { value: "any", label: "전체" },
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

export const PERIOD_OPTIONS: { value: PeriodOption; label: string; labelEn: string }[] = [
  { value: "7d", label: "최근 7일", labelEn: "Last 7 days" },
  { value: "30d", label: "최근 30일", labelEn: "Last 30 days" },
  { value: "90d", label: "최근 90일", labelEn: "Last 90 days" },
  { value: "365d", label: "최근 1년", labelEn: "Last year" },
  { value: "all", label: "모든 날짜", labelEn: "All time" },
];

export const DURATION_OPTIONS: { value: DurationOption; label: string; labelEn: string }[] = [
  { value: "any", label: "길이 전체", labelEn: "Any length" },
  { value: "no-shorts", label: "숏츠 제외", labelEn: "No shorts" },
  { value: "shorts", label: "숏츠만", labelEn: "Shorts only" },
  { value: "short", label: "8분 미만", labelEn: "Under 8 min" },
  { value: "medium", label: "8~20분", labelEn: "8–20 min" },
  { value: "long", label: "20분 이상", labelEn: "Over 20 min" },
];

export const REGION_OPTIONS: { value: RegionOption; label: string; labelEn: string; flag: string; lang: string }[] = [
  { value: "KR", label: "한국", labelEn: "Korea", flag: "🇰🇷", lang: "ko" },
  { value: "US", label: "미국", labelEn: "USA", flag: "🇺🇸", lang: "en" },
  { value: "JP", label: "일본", labelEn: "Japan", flag: "🇯🇵", lang: "ja" },
  { value: "TW", label: "대만", labelEn: "Taiwan", flag: "🇹🇼", lang: "zh" },
  { value: "VN", label: "베트남", labelEn: "Vietnam", flag: "🇻🇳", lang: "vi" },
  { value: "TH", label: "태국", labelEn: "Thailand", flag: "🇹🇭", lang: "th" },
  { value: "GB", label: "영국", labelEn: "UK", flag: "🇬🇧", lang: "en" },
  { value: "BR", label: "브라질", labelEn: "Brazil", flag: "🇧🇷", lang: "pt" },
  { value: "GLOBAL", label: "글로벌", labelEn: "Global", flag: "🌏", lang: "" },
];

export const ITEMS_PER_PAGE = 12;

// Noise filter: exclude meaningless channels/videos
export const MIN_SUBSCRIBER_COUNT = 100;
export const MIN_VIEW_COUNT = 500;

// Ad/promoted video detection threshold
// Videos with extremely low engagement relative to views are likely promoted
export const AD_SUSPECT_ENGAGEMENT_THRESHOLD = 0.3; // < 0.3% engagement rate
