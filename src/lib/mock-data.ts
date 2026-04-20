import type { Video, Channel, SearchParams, SearchResult } from "@/types";
import {
  calculateOutlierScore,
  getOutlierBadge,
  calculateEngagementRate,
  getEngagementGrade,
  isSuspectedAd,
} from "./scoring";
import { ITEMS_PER_PAGE } from "./constants";

const MOCK_CHANNELS: Channel[] = [
  { id: "ch1", title: "코딩하는거니", thumbnailUrl: "https://yt3.ggpht.com/placeholder1", subscriberCount: 45000, videoCount: 120, totalViews: 8500000, },
  { id: "ch2", title: "먹방천국", thumbnailUrl: "https://yt3.ggpht.com/placeholder2", subscriberCount: 320000, videoCount: 450, totalViews: 180000000, },
  { id: "ch3", title: "TechReview KR", thumbnailUrl: "https://yt3.ggpht.com/placeholder3", subscriberCount: 890000, videoCount: 230, totalViews: 420000000, },
  { id: "ch4", title: "Daily Vlog 민지", thumbnailUrl: "https://yt3.ggpht.com/placeholder4", subscriberCount: 12000, videoCount: 85, totalViews: 2100000, },
  { id: "ch5", title: "Gaming Pro KR", thumbnailUrl: "https://yt3.ggpht.com/placeholder5", subscriberCount: 2100000, videoCount: 800, totalViews: 950000000, },
  { id: "ch6", title: "운동하는 의사", thumbnailUrl: "https://yt3.ggpht.com/placeholder6", subscriberCount: 78000, videoCount: 95, totalViews: 15000000, },
  { id: "ch7", title: "Music Studio 서울", thumbnailUrl: "https://yt3.ggpht.com/placeholder7", subscriberCount: 5500, videoCount: 40, totalViews: 850000, },
  { id: "ch8", title: "여행 가자", thumbnailUrl: "https://yt3.ggpht.com/placeholder8", subscriberCount: 156000, videoCount: 200, totalViews: 62000000, },
  { id: "ch9", title: "스타트업 런치패드", thumbnailUrl: "https://yt3.ggpht.com/placeholder9", subscriberCount: 28000, videoCount: 60, totalViews: 4200000, },
  { id: "ch10", title: "K-Beauty Lab", thumbnailUrl: "https://yt3.ggpht.com/placeholder10", subscriberCount: 430000, videoCount: 310, totalViews: 195000000, },
];

interface RawVideoData {
  title: string;
  channelIdx: number;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  durationSeconds: number;
  categoryId: string;
  daysAgo: number;
  tags: string[];
}

const RAW_VIDEOS: RawVideoData[] = [
  // MEGA outliers (100x+)
  { title: "이 코딩 트릭 하나로 연봉 2배? 시니어 개발자가 알려주는 비밀", channelIdx: 0, viewCount: 12500000, likeCount: 450000, commentCount: 28000, durationSeconds: 845, categoryId: "27", daysAgo: 5, tags: ["코딩", "개발자", "연봉", "프로그래밍"] },
  { title: "편의점 신상 30개 다 먹어봤습니다 (충격 결과)", channelIdx: 1, viewCount: 85000000, likeCount: 2100000, commentCount: 95000, durationSeconds: 1230, categoryId: "24", daysAgo: 3, tags: ["먹방", "편의점", "신상", "리뷰"] },
  { title: "ChatGPT가 못하는 것 5가지 (AI 개발자가 직접 테스트)", channelIdx: 2, viewCount: 45000000, likeCount: 980000, commentCount: 42000, durationSeconds: 920, categoryId: "28", daysAgo: 7, tags: ["ChatGPT", "AI", "인공지능", "테크"] },

  // HIGH outliers (50x+)
  { title: "3일 만에 만든 앱으로 월 500만원 벌기", channelIdx: 0, viewCount: 5800000, likeCount: 210000, commentCount: 15000, durationSeconds: 1150, categoryId: "27", daysAgo: 12, tags: ["앱개발", "사이드프로젝트", "수익화"] },
  { title: "회전초밥 200접시 도전 (위장이 남아나질 않아...)", channelIdx: 1, viewCount: 42000000, likeCount: 890000, commentCount: 51000, durationSeconds: 1540, categoryId: "24", daysAgo: 15, tags: ["먹방", "회전초밥", "도전"] },
  { title: "아이폰 16 vs 갤럭시 S25 진짜 승자는?", channelIdx: 2, viewCount: 28000000, likeCount: 520000, commentCount: 38000, durationSeconds: 1420, categoryId: "28", daysAgo: 20, tags: ["아이폰", "갤럭시", "비교", "리뷰"] },
  { title: "세계에서 가장 비싼 호텔 하루 1억원짜리 룸 투어", channelIdx: 7, viewCount: 21000000, likeCount: 480000, commentCount: 22000, durationSeconds: 960, categoryId: "22", daysAgo: 8, tags: ["호텔", "럭셔리", "여행", "룸투어"] },
  { title: "기타 독학 30일 챌린지 결과가 미쳤다", channelIdx: 6, viewCount: 1800000, likeCount: 95000, commentCount: 8200, durationSeconds: 780, categoryId: "10", daysAgo: 18, tags: ["기타", "독학", "챌린지", "음악"] },

  // GOOD outliers (25x+)
  { title: "하루 1만보 걷기 100일 한 결과 (체중 변화)", channelIdx: 5, viewCount: 4200000, likeCount: 180000, commentCount: 9500, durationSeconds: 680, categoryId: "26", daysAgo: 25, tags: ["운동", "건강", "다이어트", "걷기"] },
  { title: "서울에서 제주까지 자전거로 갈 수 있을까?", channelIdx: 3, viewCount: 850000, likeCount: 42000, commentCount: 5100, durationSeconds: 2400, categoryId: "22", daysAgo: 14, tags: ["자전거", "여행", "도전", "서울제주"] },
  { title: "스타트업 3년차 대표의 하루 루틴 (현실 버전)", channelIdx: 8, viewCount: 2100000, likeCount: 78000, commentCount: 6200, durationSeconds: 890, categoryId: "24", daysAgo: 10, tags: ["스타트업", "루틴", "CEO"] },
  { title: "K-뷰티 vs J-뷰티 블라인드 테스트", channelIdx: 9, viewCount: 18500000, likeCount: 320000, commentCount: 18000, durationSeconds: 1050, categoryId: "26", daysAgo: 6, tags: ["뷰티", "화장품", "블라인드테스트"] },
  { title: "게임하면서 돈 벌 수 있는 현실적인 방법 5가지", channelIdx: 4, viewCount: 35000000, likeCount: 720000, commentCount: 28000, durationSeconds: 1180, categoryId: "20", daysAgo: 22, tags: ["게임", "수익", "유튜브", "스트리밍"] },

  // AVG (< 25x)
  { title: "이번 주 넷플릭스 신작 추천 TOP 5", channelIdx: 2, viewCount: 1200000, likeCount: 35000, commentCount: 2800, durationSeconds: 620, categoryId: "24", daysAgo: 2, tags: ["넷플릭스", "추천", "드라마"] },
  { title: "맥북 프로 M4 개봉기 + 2주 사용 후기", channelIdx: 2, viewCount: 980000, likeCount: 28000, commentCount: 3200, durationSeconds: 1340, categoryId: "28", daysAgo: 30, tags: ["맥북", "M4", "리뷰", "개봉기"] },
  { title: "오늘 뭐 먹지? 집밥 레시피 모음", channelIdx: 1, viewCount: 520000, likeCount: 18000, commentCount: 1200, durationSeconds: 780, categoryId: "24", daysAgo: 45, tags: ["요리", "레시피", "집밥"] },
  { title: "매일 아침 5시 기상 한 달 후기", channelIdx: 5, viewCount: 180000, likeCount: 9500, commentCount: 820, durationSeconds: 540, categoryId: "26", daysAgo: 35, tags: ["루틴", "미라클모닝", "자기계발"] },
  { title: "캠핑 브이로그 | 강원도 숨은 명소", channelIdx: 3, viewCount: 32000, likeCount: 1800, commentCount: 220, durationSeconds: 1680, categoryId: "22", daysAgo: 60, tags: ["캠핑", "브이로그", "강원도"] },
  { title: "뮤직 프로덕션 튜토리얼 EP.12", channelIdx: 6, viewCount: 25000, likeCount: 1200, commentCount: 180, durationSeconds: 2100, categoryId: "10", daysAgo: 50, tags: ["음악", "프로덕션", "튜토리얼"] },
  { title: "투자 포트폴리오 리밸런싱 하는 법", channelIdx: 8, viewCount: 85000, likeCount: 4200, commentCount: 580, durationSeconds: 1020, categoryId: "27", daysAgo: 40, tags: ["투자", "포트폴리오", "재테크"] },

  // Shorts (< 60s)
  { title: "개발자 면접 꿀팁 #shorts", channelIdx: 0, viewCount: 8900000, likeCount: 520000, commentCount: 12000, durationSeconds: 45, categoryId: "27", daysAgo: 1, tags: ["shorts", "개발자", "면접"] },
  { title: "이 음식 진짜 맛있나? 리액션 #shorts", channelIdx: 1, viewCount: 15000000, likeCount: 890000, commentCount: 32000, durationSeconds: 30, categoryId: "24", daysAgo: 2, tags: ["shorts", "먹방", "리액션"] },
  { title: "30초 스트레칭으로 허리 통증 해결 #shorts", channelIdx: 5, viewCount: 6200000, likeCount: 280000, commentCount: 8500, durationSeconds: 35, categoryId: "26", daysAgo: 4, tags: ["shorts", "스트레칭", "건강"] },

  // More variety
  { title: "프로게이머 은퇴 후 첫 일반인 대회 참가", channelIdx: 4, viewCount: 18000000, likeCount: 650000, commentCount: 35000, durationSeconds: 1850, categoryId: "20", daysAgo: 9, tags: ["게임", "프로게이머", "대회"] },
  { title: "유럽 배낭여행 2주 경비 총정리 (2024)", channelIdx: 7, viewCount: 4500000, likeCount: 120000, commentCount: 7800, durationSeconds: 1320, categoryId: "22", daysAgo: 28, tags: ["유럽", "배낭여행", "경비"] },
  { title: "피부과 전문의가 추천하는 선크림 TOP 3", channelIdx: 9, viewCount: 9200000, likeCount: 210000, commentCount: 11000, durationSeconds: 720, categoryId: "26", daysAgo: 11, tags: ["선크림", "피부", "추천"] },
  { title: "Next.js 14 완벽 가이드 (2시간 마스터)", channelIdx: 0, viewCount: 2800000, likeCount: 95000, commentCount: 5800, durationSeconds: 7200, categoryId: "27", daysAgo: 32, tags: ["Next.js", "프론트엔드", "튜토리얼"] },
  { title: "한국 래퍼 TOP 10 랭킹 (실력 기준)", channelIdx: 6, viewCount: 3500000, likeCount: 180000, commentCount: 25000, durationSeconds: 950, categoryId: "10", daysAgo: 16, tags: ["힙합", "래퍼", "랭킹", "음악"] },
  { title: "스타트업 투자 유치 피칭 실전 팁", channelIdx: 8, viewCount: 1500000, likeCount: 52000, commentCount: 3800, durationSeconds: 1100, categoryId: "27", daysAgo: 21, tags: ["스타트업", "투자", "피칭", "VC"] },
  { title: "K-뷰티 루틴 외국인 반응 모음", channelIdx: 9, viewCount: 32000000, likeCount: 850000, commentCount: 42000, durationSeconds: 880, categoryId: "26", daysAgo: 4, tags: ["뷰티", "외국인반응", "스킨케어"] },
];

function buildMockVideo(raw: RawVideoData, index: number): Video {
  const channel = MOCK_CHANNELS[raw.channelIdx];
  const publishedAt = new Date(Date.now() - raw.daysAgo * 86400000).toISOString();
  const score = calculateOutlierScore(
    raw.viewCount,
    channel.totalViews,
    channel.videoCount,
    raw.likeCount,
    raw.commentCount,
    channel.subscriberCount,
    publishedAt
  );
  const engRate = calculateEngagementRate(raw.viewCount, raw.likeCount, raw.commentCount);

  const hours = Math.floor(raw.durationSeconds / 3600);
  const minutes = Math.floor((raw.durationSeconds % 3600) / 60);
  const seconds = raw.durationSeconds % 60;
  const duration = `PT${hours > 0 ? hours + "H" : ""}${minutes > 0 ? minutes + "M" : ""}${seconds > 0 ? seconds + "S" : ""}`;

  return {
    id: `mock_${index}`,
    title: raw.title,
    thumbnailUrl: `https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg`,
    channelId: channel.id,
    channel,
    publishedAt,
    viewCount: raw.viewCount,
    likeCount: raw.likeCount,
    commentCount: raw.commentCount,
    duration,
    durationSeconds: raw.durationSeconds,
    categoryId: raw.categoryId,
    tags: raw.tags,
    description: `${raw.title} - 자세한 내용은 영상을 확인해주세요.`,
    outlierScore: score,
    outlierBadge: getOutlierBadge(score),
    engagementGrade: getEngagementGrade(engRate),
    engagementRate: engRate,
    isSuspectedAd: isSuspectedAd(raw.viewCount, raw.likeCount, raw.commentCount),
  };
}

const MOCK_VIDEOS: Video[] = RAW_VIDEOS.map((raw, i) => buildMockVideo(raw, i));

function matchesDuration(durationSeconds: number, filter: string): boolean {
  switch (filter) {
    case "no-shorts": return durationSeconds >= 60;
    case "shorts": return durationSeconds < 60;
    case "short": return durationSeconds >= 60 && durationSeconds < 480;
    case "medium": return durationSeconds >= 480 && durationSeconds < 1200;
    case "long": return durationSeconds >= 1200;
    default: return true;
  }
}

function matchesSubscriberRange(subscriberCount: number, range: string): boolean {
  switch (range) {
    case "0-100K": return subscriberCount < 100000;
    case "0-5K": return subscriberCount < 5000;
    case "0-10K": return subscriberCount < 10000;
    case "0-50K": return subscriberCount < 50000;
    case "0-100K": return subscriberCount < 100000;
    case "0-1K": return subscriberCount < 1000;
    case "1K-10K": return subscriberCount >= 1000 && subscriberCount < 10000;
    case "10K-100K": return subscriberCount >= 10000 && subscriberCount < 100000;
    case "100K-1M": return subscriberCount >= 100000 && subscriberCount < 1000000;
    case "1M+": return subscriberCount >= 1000000;
    default: return true;
  }
}

function matchesPeriod(publishedAt: string, period: string): boolean {
  if (period === "all") return true;
  const days = parseInt(period);
  if (isNaN(days)) return true;
  const cutoff = Date.now() - days * 86400000;
  return new Date(publishedAt).getTime() >= cutoff;
}

export function filterMockData(params: SearchParams): SearchResult {
  let filtered = [...MOCK_VIDEOS];

  // Text search
  if (params.q) {
    const q = params.q.toLowerCase();
    filtered = filtered.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        v.tags.some((t) => t.toLowerCase().includes(q)) ||
        v.channel.title.toLowerCase().includes(q)
    );
  }

  // Category
  if (params.category && params.category !== "all") {
    filtered = filtered.filter((v) => v.categoryId === params.category);
  }

  // Min score
  if (params.minScore > 0) {
    filtered = filtered.filter((v) => v.outlierScore >= params.minScore);
  }

  // Subscriber range
  if (params.subRange && params.subRange !== "any") {
    filtered = filtered.filter((v) =>
      matchesSubscriberRange(v.channel.subscriberCount, params.subRange)
    );
  }

  // Period
  if (params.period && params.period !== "all") {
    filtered = filtered.filter((v) => matchesPeriod(v.publishedAt, params.period));
  }

  // Duration
  if (params.duration && params.duration !== "any") {
    filtered = filtered.filter((v) => matchesDuration(v.durationSeconds, params.duration));
  }

  // Sort
  switch (params.sort) {
    case "outlier":
      filtered.sort((a, b) => b.outlierScore - a.outlierScore);
      break;
    case "views":
      filtered.sort((a, b) => b.viewCount - a.viewCount);
      break;
    case "engagement":
      filtered.sort((a, b) => b.engagementRate - a.engagementRate);
      break;
    case "recent":
      filtered.sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
      break;
  }

  const totalCount = filtered.length;
  const start = (params.page - 1) * ITEMS_PER_PAGE;
  const paged = filtered.slice(start, start + ITEMS_PER_PAGE);

  return {
    videos: paged,
    totalCount,
    hasMore: start + ITEMS_PER_PAGE < totalCount,
  };
}

export function findMockVideo(id: string): Video | undefined {
  return MOCK_VIDEOS.find((v) => v.id === id);
}
