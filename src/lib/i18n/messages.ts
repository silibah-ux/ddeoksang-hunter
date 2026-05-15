export type Locale = "ko" | "en";

export const LOCALES: Locale[] = ["ko", "en"];

const ko = {
  nav: {
    explore: "탐색",
    curated: "큐레이션",
    favorites: "즐겨찾기",
    toggleLocale: "Switch to English",
  },
  home: {
    heroTitle: "떡상 영상을 사냥하세요",
    heroSubtitle:
      "채널 규모 대비 폭발한 영상을 찾아드립니다 · 숨은 떡상부터 메가 히트까지",
    popularKeywords: "인기 키워드로 떡상 사냥을 시작하세요",
    retry: "다시 시도",
    autoRetrying: (n: number) =>
      `1페이지에서 결과를 못 찾아 ${n}페이지 자동 검색 중...`,
    outliersSpotted: (n: number) => `떡상 ${n}개 포착`,
    filteredFrom: (n: number) => `(${n}개 중 필터링)`,
    pagesSearched: (n: number) => `· ${n}페이지 검색됨`,
    loadMore: "더 보기",
    searching: "검색 중...",
    fetchMore: "YouTube에서 추가 50개 검색",
    usesQuota: (cur: number, max: number) =>
      `API 할당량을 사용합니다 (${cur}/${max} 페이지)`,
    emptyTitle: "결과가 없습니다",
    emptySubtitle: "다른 키워드나 필터로 다시 시도해 보세요",
  },
  errors: {
    rateLimit: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요.",
    quotaExceeded:
      "YouTube API 할당량을 초과했습니다. 내일 다시 시도해주세요.",
    searchFailed: (s: number) => `검색 실패 (${s})`,
    unknown: "알 수 없는 오류가 발생했습니다",
  },
  search: {
    placeholder: "키워드 입력 후 Enter (빈 칸이면 전체 떡상 사냥)",
  },
  filter: {
    minScore: "최소 점수",
    minSubs: "최소 구독",
    maxSubs: "최대 구독",
    reset: "초기화",
    all: "전체",
  },
  card: {
    shorts: "숏츠",
    longForm: "롱폼",
    addFavorite: "즐겨찾기 추가",
    removeFavorite: "즐겨찾기 해제",
    watchOnYoutube: "YouTube에서 보기",
    subscribers: (n: string) => `구독자 ${n}`,
  },
  modal: {
    views: "조회수",
    likes: "좋아요",
    comments: "댓글",
    avgViewsPerVideo: "영상당 평균 조회수",
    viewsPerSubscriber: "조회수 / 구독자",
    outlierScore: "떡상 점수",
    engagementRate: "참여율",
    tags: "태그",
    description: "설명",
    videoCount: (n: number) => `영상 ${n}개`,
    outlierAnalysis: "떡상 분석",
  },
  keywords: {
    mukbang: "먹방",
    coding: "코딩",
    travel: "여행",
    game: "게임",
    beauty: "뷰티",
    workout: "운동",
    vlog: "브이로그",
    stock: "주식",
    cooking: "요리",
  },
};

const en: typeof ko = {
  nav: {
    explore: "Explore",
    curated: "Curated",
    favorites: "Favorites",
    toggleLocale: "한국어로 보기",
  },
  home: {
    heroTitle: "Hunt down outlier videos",
    heroSubtitle:
      "Find videos that outperform their channel average · from hidden gems to mega hits",
    popularKeywords: "Start hunting with a popular keyword",
    retry: "Retry",
    autoRetrying: (n: number) =>
      `No matches on page 1 — auto-searching page ${n}...`,
    outliersSpotted: (n: number) =>
      `${n} outlier${n === 1 ? "" : "s"} spotted`,
    filteredFrom: (n: number) => `(filtered from ${n})`,
    pagesSearched: (n: number) =>
      `· ${n} page${n === 1 ? "" : "s"} searched`,
    loadMore: "Load more",
    searching: "Searching...",
    fetchMore: "Fetch 50 more from YouTube",
    usesQuota: (cur: number, max: number) =>
      `Uses API quota (${cur}/${max} pages)`,
    emptyTitle: "No results",
    emptySubtitle: "Try a different keyword or filter",
  },
  errors: {
    rateLimit: "Too many requests. Please try again shortly.",
    quotaExceeded: "YouTube API quota exceeded. Please try again tomorrow.",
    searchFailed: (s: number) => `Search failed (${s})`,
    unknown: "An unknown error occurred",
  },
  search: {
    placeholder: "Type a keyword and press Enter (blank = all outliers)",
  },
  filter: {
    minScore: "Min score",
    minSubs: "Min subs",
    maxSubs: "Max subs",
    reset: "Reset",
    all: "All",
  },
  card: {
    shorts: "Shorts",
    longForm: "Long-form",
    addFavorite: "Add to favorites",
    removeFavorite: "Remove from favorites",
    watchOnYoutube: "Watch on YouTube",
    subscribers: (n: string) => `${n} subscribers`,
  },
  modal: {
    views: "Views",
    likes: "Likes",
    comments: "Comments",
    avgViewsPerVideo: "Avg views per video",
    viewsPerSubscriber: "Views / Subscribers",
    outlierScore: "Outlier score",
    engagementRate: "Engagement rate",
    tags: "Tags",
    description: "Description",
    videoCount: (n: number) => `${n} video${n === 1 ? "" : "s"}`,
    outlierAnalysis: "Outlier analysis",
  },
  keywords: {
    mukbang: "Mukbang",
    coding: "Coding",
    travel: "Travel",
    game: "Gaming",
    beauty: "Beauty",
    workout: "Workout",
    vlog: "Vlog",
    stock: "Stocks",
    cooking: "Cooking",
  },
};

export const messages: Record<Locale, typeof ko> = { ko, en };

export type Messages = typeof ko;
