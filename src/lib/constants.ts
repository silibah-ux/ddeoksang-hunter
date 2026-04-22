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
  { id: "all", label: "전체" },
  { id: "20", label: "게임" },
  { id: "10", label: "음악" },
  { id: "24", label: "엔터테인먼트" },
  { id: "27", label: "교육" },
  { id: "28", label: "기술/IT" },
  { id: "17", label: "스포츠" },
  { id: "25", label: "뉴스" },
  { id: "23", label: "코미디" },
  { id: "26", label: "하우투" },
  { id: "22", label: "브이로그" },
  { id: "1", label: "영화" },
] as const;

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "outlier", label: "아웃라이어 점수" },
  { value: "views", label: "조회수" },
  { value: "engagement", label: "참여도" },
  { value: "recent", label: "최신순" },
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

export const PERIOD_OPTIONS: { value: PeriodOption; label: string }[] = [
  { value: "7d", label: "최근 7일" },
  { value: "30d", label: "최근 30일" },
  { value: "90d", label: "최근 90일" },
  { value: "365d", label: "최근 1년" },
  { value: "all", label: "모든 날짜" },
];

export const DURATION_OPTIONS: { value: DurationOption; label: string }[] = [
  { value: "any", label: "길이 전체" },
  { value: "no-shorts", label: "숏츠 제외" },
  { value: "shorts", label: "숏츠만" },
  { value: "short", label: "8분 미만" },
  { value: "medium", label: "8~20분" },
  { value: "long", label: "20분 이상" },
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
