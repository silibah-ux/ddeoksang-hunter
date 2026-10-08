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
    advanced: "상세 필터",
    advancedActive: (n: number) => `상세 필터 · ${n}개 적용`,
    minViews: "최소 조회수",
    maxViews: "최대 조회수",
    minLikes: "최소 좋아요",
    minComments: "최소 댓글",
    minEngagement: "최소 참여율 (%)",
    minVelocity: "최소 일평균 조회수",
    minSubRatio: "최소 조회수/구독자 (배)",
    minDuration: "최소 길이 (분)",
    maxDuration: "최대 길이 (분)",
    dateFrom: "업로드 시작일",
    dateTo: "업로드 종료일",
    dateNote: "날짜는 UTC 기준입니다. 비워 두면 제한 없음.",
    clearAdvanced: "상세 필터 초기화",
  },
  card: {
    shorts: "숏츠",
    longForm: "롱폼",
    addFavorite: "즐겨찾기 추가",
    removeFavorite: "즐겨찾기 해제",
    watchOnYoutube: "YouTube에서 보기",
    subscribers: (n: string) => `구독자 ${n}`,
    perDay: (n: string) => `${n}/일`,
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
    baselineMedian: (n: number) => `채널 중앙값 조회수 (최근 ${n}개)`,
    baselineMean: "채널 평균 조회수 (추정)",
    vsBaseline: "기준선 대비 배수",
    viewsPerDay: "일평균 조회수",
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
  scoreInfo: {
    toggle: "점수 계산 방식",
    outlierTitle: "떡상 점수",
    outlierBodyBefore:
      "채널 최근 영상 조회수의 중앙값 대비 해당 영상의 성과 배수 (쇼츠는 쇼츠끼리, 최근 3일 이내 영상은 제외). 비교할 영상이 부족하면 채널 평균으로 대체. ",
    outlierBodyHighlight: "좋아요와 댓글",
    outlierBodyAfter:
      "이 높을수록 보정 점수가 올라감. 댓글은 좋아요보다 2배 가중치.",
    engagementTitle: "참여율",
    engagementBodyBefore: "시청자 반응도. (좋아요 + 댓글×2) / 조회수. ",
    engagementBodyHighlight: "광고 영상",
    engagementBodyAfter:
      "은 조회수 대비 참여율이 0.3% 미만으로 자동 제외됨.",
    autoExclude:
      "자동 제외: 구독자 100명 미만 · 조회수 500 미만 · 참여율 0.3% 미만 (광고 의심)",
  },
  curated: {
    heroTitle: "오늘의 떡상",
    heroSubtitle: "매일 자동 수집되는 고품질 떡상 영상 모음",
    fetchFailed: "조회 실패",
    score30: "점수 30+",
    score50: "점수 50+ (HIGH)",
    score100: "점수 100+ (MEGA)",
    collected: (n: number) => `${n}개 수집됨`,
    cronSchedule:
      "큐레이션 데이터는 매일 오후 5시대(UTC 08:30 = KST 17:30)에 자동 수집됩니다.",
    firstRunHint: "첫 수집이 완료되지 않았다면 빈 상태로 보일 수 있어요.",
  },
  favorites: {
    heroTitle: "내 사냥 노트",
    heroSubtitle: (n: number) => `저장한 떡상 영상 ${n}개`,
    loading: "로딩 중...",
    loadingDetail: "저장된 영상을 불러오는 중입니다...",
    clearAll: "전체 삭제",
    confirmClearAll: (n: number) => `즐겨찾기 ${n}개를 모두 삭제할까요?`,
    emptyTitle: "아직 잡은 떡상이 없어요",
    emptyHint: "영상 카드의 하트 아이콘으로 사냥감을 저장해보세요",
    startHunting: "떡상 사냥 시작",
  },
  footer: {
    copyright: "© 2026 떡상헌터 · YouTube 공식 파트너 아님 · 모든 영상은 YouTube 소유",
    retentionNote: "데이터 보관: 90일 미갱신 영상 자동 삭제 · 새로고침: 24시간",
    privacy: "개인정보처리방침",
    terms: "이용약관",
    contact: "문의",
  },
  relativeTime: {
    justNow: "방금 전",
    minutesAgo: (n: number) => `${n}분 전`,
    hoursAgo: (n: number) => `${n}시간 전`,
    daysAgo: (n: number) => `${n}일 전`,
    monthsAgo: (n: number) => `${n}개월 전`,
    yearsAgo: (n: number) => `${n}년 전`,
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
    advanced: "Advanced filters",
    advancedActive: (n: number) => `Advanced filters · ${n} active`,
    minViews: "Min views",
    maxViews: "Max views",
    minLikes: "Min likes",
    minComments: "Min comments",
    minEngagement: "Min engagement (%)",
    minVelocity: "Min views per day",
    minSubRatio: "Min views / subscribers (×)",
    minDuration: "Min length (min)",
    maxDuration: "Max length (min)",
    dateFrom: "Uploaded from",
    dateTo: "Uploaded until",
    dateNote: "Dates are UTC. Leave blank for no limit.",
    clearAdvanced: "Clear advanced filters",
  },
  card: {
    shorts: "Shorts",
    longForm: "Long-form",
    addFavorite: "Add to favorites",
    removeFavorite: "Remove from favorites",
    watchOnYoutube: "Watch on YouTube",
    subscribers: (n: string) => `${n} subscribers`,
    perDay: (n: string) => `${n}/day`,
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
    baselineMedian: (n: number) => `Channel median views (last ${n})`,
    baselineMean: "Channel average views (estimate)",
    vsBaseline: "Multiple of baseline",
    viewsPerDay: "Views per day",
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
  scoreInfo: {
    toggle: "How scores are calculated",
    outlierTitle: "Outlier score",
    outlierBodyBefore:
      "Performance multiple vs. the median views of the channel's recent uploads (Shorts compare with Shorts; uploads under 3 days old are ignored). Falls back to the channel average when there isn't enough history. Higher ",
    outlierBodyHighlight: "likes and comments",
    outlierBodyAfter:
      " lift the adjusted score. Comments are weighted 2× compared to likes.",
    engagementTitle: "Engagement rate",
    engagementBodyBefore:
      "Viewer reaction rate. (Likes + Comments×2) / Views. ",
    engagementBodyHighlight: "Promoted videos",
    engagementBodyAfter:
      " with engagement below 0.3% are auto-excluded.",
    autoExclude:
      "Auto-excluded: under 100 subscribers · under 500 views · engagement below 0.3% (likely promoted)",
  },
  curated: {
    heroTitle: "Today's outliers",
    heroSubtitle: "Daily auto-curated high-quality outlier videos",
    fetchFailed: "Failed to load",
    score30: "Score 30+",
    score50: "Score 50+ (HIGH)",
    score100: "Score 100+ (MEGA)",
    collected: (n: number) => `${n} collected`,
    cronSchedule:
      "Curated data is auto-collected daily around 08:30 UTC (17:30 KST).",
    firstRunHint:
      "If the first run hasn't completed, this may appear empty for a while.",
  },
  favorites: {
    heroTitle: "My hunt log",
    heroSubtitle: (n: number) =>
      `${n} saved outlier${n === 1 ? "" : "s"}`,
    loading: "Loading...",
    loadingDetail: "Loading your saved videos...",
    clearAll: "Clear all",
    confirmClearAll: (n: number) =>
      `Remove all ${n} favorite${n === 1 ? "" : "s"}?`,
    emptyTitle: "No outliers caught yet",
    emptyHint: "Tap the heart on any video card to save it",
    startHunting: "Start hunting",
  },
  footer: {
    copyright: "© 2026 OutlierScope · Not an official YouTube partner · All videos owned by YouTube",
    retentionNote: "Data retention: videos inactive for 90 days auto-deleted · Refresh: 24 h",
    privacy: "Privacy Policy",
    terms: "Terms of Service",
    contact: "Contact",
  },
  relativeTime: {
    justNow: "just now",
    minutesAgo: (n: number) => `${n} minute${n === 1 ? "" : "s"} ago`,
    hoursAgo: (n: number) => `${n} hour${n === 1 ? "" : "s"} ago`,
    daysAgo: (n: number) => `${n} day${n === 1 ? "" : "s"} ago`,
    monthsAgo: (n: number) => `${n} month${n === 1 ? "" : "s"} ago`,
    yearsAgo: (n: number) => `${n} year${n === 1 ? "" : "s"} ago`,
  },
};

export const messages: Record<Locale, typeof ko> = { ko, en };

export type Messages = typeof ko;
