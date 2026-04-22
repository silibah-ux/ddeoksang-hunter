import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function calculateOutlierScore(
  viewCount: number,
  channelTotalViews: number,
  channelVideoCount: number,
  likeCount: number,
  commentCount: number,
  subscriberCount: number,
  publishedAt: string,
): number {
  if (channelVideoCount === 0 || channelTotalViews === 0 || viewCount === 0) return 0;
  const avgViewsPerVideo = channelTotalViews / channelVideoCount;
  const outlierRatio = viewCount / avgViewsPerVideo;
  const likeRate = likeCount / viewCount;
  const commentRate = commentCount / viewCount;
  const engagementMultiplier = Math.log1p(likeRate * 15) + Math.log1p(commentRate * 30);
  const daysOld = (Date.now() - new Date(publishedAt).getTime()) / 86400000;
  let recencyBonus = 1.0;
  if (daysOld <= 7) recencyBonus = 1.3;
  else if (daysOld <= 30) recencyBonus = 1.15;
  else if (daysOld <= 90) recencyBonus = 1.05;
  else if (daysOld > 365) recencyBonus = 0.85;
  let channelBonus = 1.0;
  if (subscriberCount < 1000) channelBonus = 1.3;
  else if (subscriberCount < 10000) channelBonus = 1.15;
  else if (subscriberCount < 100000) channelBonus = 1.05;
  return Math.round(outlierRatio * (1 + engagementMultiplier) * recencyBonus * channelBonus * 10) / 10;
}

function getOutlierBadge(score: number): string {
  if (score >= 100) return "MEGA";
  if (score >= 50) return "HIGH";
  if (score >= 25) return "GOOD";
  return "AVG";
}

function calculateEngagementRate(viewCount: number, likeCount: number, commentCount: number): number {
  if (viewCount === 0) return 0;
  return Math.round(((likeCount + commentCount * 2) / viewCount) * 10000) / 100;
}

function getEngagementGrade(rate: number): string {
  if (rate >= 15) return "S";
  if (rate >= 10) return "A+";
  if (rate >= 5) return "A";
  if (rate >= 2) return "B";
  return "C";
}

function buildDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `PT${h > 0 ? h + "H" : ""}${m > 0 ? m + "M" : ""}${s > 0 ? s + "S" : ""}`;
}

const CHANNELS = [
  { id: "UC_seed_ch1", title: "코딩하는거니", subscriberCount: 45000, videoCount: 120, totalViews: 8_500_000 },
  { id: "UC_seed_ch2", title: "먹방천국", subscriberCount: 320000, videoCount: 450, totalViews: 180_000_000 },
  { id: "UC_seed_ch3", title: "TechReview KR", subscriberCount: 890000, videoCount: 230, totalViews: 420_000_000 },
  { id: "UC_seed_ch4", title: "Daily Vlog 민지", subscriberCount: 12000, videoCount: 85, totalViews: 2_100_000 },
  { id: "UC_seed_ch5", title: "Gaming Pro KR", subscriberCount: 2_100_000, videoCount: 800, totalViews: 950_000_000 },
  { id: "UC_seed_ch6", title: "운동하는 의사", subscriberCount: 78000, videoCount: 95, totalViews: 15_000_000 },
  { id: "UC_seed_ch7", title: "Music Studio 서울", subscriberCount: 5500, videoCount: 40, totalViews: 850_000 },
  { id: "UC_seed_ch8", title: "여행 가자", subscriberCount: 156000, videoCount: 200, totalViews: 62_000_000 },
  { id: "UC_seed_ch9", title: "스타트업 런치패드", subscriberCount: 28000, videoCount: 60, totalViews: 4_200_000 },
  { id: "UC_seed_ch10", title: "K-Beauty Lab", subscriberCount: 430000, videoCount: 310, totalViews: 195_000_000 },
];

interface RawVideo {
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

const RAW_VIDEOS: RawVideo[] = [
  // MEGA (100x+)
  { title: "이 코딩 트릭 하나로 연봉 2배? 시니어 개발자가 알려주는 비밀", channelIdx: 0, viewCount: 12_500_000, likeCount: 450_000, commentCount: 28_000, durationSeconds: 845, categoryId: "27", daysAgo: 5, tags: ["코딩", "개발자", "연봉", "프로그래밍"] },
  { title: "편의점 신상 30개 다 먹어봤습니다 (충격 결과)", channelIdx: 1, viewCount: 85_000_000, likeCount: 2_100_000, commentCount: 95_000, durationSeconds: 1230, categoryId: "24", daysAgo: 3, tags: ["먹방", "편의점", "신상", "리뷰"] },
  { title: "ChatGPT가 못하는 것 5가지 (AI 개발자가 직접 테스트)", channelIdx: 2, viewCount: 45_000_000, likeCount: 980_000, commentCount: 42_000, durationSeconds: 920, categoryId: "28", daysAgo: 7, tags: ["ChatGPT", "AI", "인공지능", "테크"] },
  // HIGH (50x+)
  { title: "3일 만에 만든 앱으로 월 500만원 벌기", channelIdx: 0, viewCount: 5_800_000, likeCount: 210_000, commentCount: 15_000, durationSeconds: 1150, categoryId: "27", daysAgo: 12, tags: ["앱개발", "사이드프로젝트", "수익화"] },
  { title: "회전초밥 200접시 도전 (위장이 남아나질 않아...)", channelIdx: 1, viewCount: 42_000_000, likeCount: 890_000, commentCount: 51_000, durationSeconds: 1540, categoryId: "24", daysAgo: 15, tags: ["먹방", "회전초밥", "도전"] },
  { title: "아이폰 16 vs 갤럭시 S25 진짜 승자는?", channelIdx: 2, viewCount: 28_000_000, likeCount: 520_000, commentCount: 38_000, durationSeconds: 1420, categoryId: "28", daysAgo: 20, tags: ["아이폰", "갤럭시", "비교", "리뷰"] },
  { title: "세계에서 가장 비싼 호텔 하루 1억원짜리 룸 투어", channelIdx: 7, viewCount: 21_000_000, likeCount: 480_000, commentCount: 22_000, durationSeconds: 960, categoryId: "22", daysAgo: 8, tags: ["호텔", "럭셔리", "여행"] },
  { title: "기타 독학 30일 챌린지 결과가 미쳤다", channelIdx: 6, viewCount: 1_800_000, likeCount: 95_000, commentCount: 8_200, durationSeconds: 780, categoryId: "10", daysAgo: 18, tags: ["기타", "독학", "챌린지"] },
  // GOOD (25x+)
  { title: "하루 1만보 걷기 100일 한 결과 (체중 변화)", channelIdx: 5, viewCount: 4_200_000, likeCount: 180_000, commentCount: 9_500, durationSeconds: 680, categoryId: "26", daysAgo: 25, tags: ["운동", "건강", "다이어트"] },
  { title: "서울에서 제주까지 자전거로 갈 수 있을까?", channelIdx: 3, viewCount: 850_000, likeCount: 42_000, commentCount: 5_100, durationSeconds: 2400, categoryId: "22", daysAgo: 14, tags: ["자전거", "여행", "도전"] },
  { title: "스타트업 3년차 대표의 하루 루틴 (현실 버전)", channelIdx: 8, viewCount: 2_100_000, likeCount: 78_000, commentCount: 6_200, durationSeconds: 890, categoryId: "24", daysAgo: 10, tags: ["스타트업", "루틴", "CEO"] },
  { title: "K-뷰티 vs J-뷰티 블라인드 테스트", channelIdx: 9, viewCount: 18_500_000, likeCount: 320_000, commentCount: 18_000, durationSeconds: 1050, categoryId: "26", daysAgo: 6, tags: ["뷰티", "화장품", "블라인드테스트"] },
  { title: "게임하면서 돈 벌 수 있는 현실적인 방법 5가지", channelIdx: 4, viewCount: 35_000_000, likeCount: 720_000, commentCount: 28_000, durationSeconds: 1180, categoryId: "20", daysAgo: 22, tags: ["게임", "수익", "유튜브"] },
  // AVG (<25x)
  { title: "이번 주 넷플릭스 신작 추천 TOP 5", channelIdx: 2, viewCount: 1_200_000, likeCount: 35_000, commentCount: 2_800, durationSeconds: 620, categoryId: "24", daysAgo: 2, tags: ["넷플릭스", "추천", "드라마"] },
  { title: "맥북 프로 M4 개봉기 + 2주 사용 후기", channelIdx: 2, viewCount: 980_000, likeCount: 28_000, commentCount: 3_200, durationSeconds: 1340, categoryId: "28", daysAgo: 30, tags: ["맥북", "M4", "리뷰"] },
  { title: "오늘 뭐 먹지? 집밥 레시피 모음", channelIdx: 1, viewCount: 520_000, likeCount: 18_000, commentCount: 1_200, durationSeconds: 780, categoryId: "24", daysAgo: 45, tags: ["요리", "레시피", "집밥"] },
  { title: "매일 아침 5시 기상 한 달 후기", channelIdx: 5, viewCount: 180_000, likeCount: 9_500, commentCount: 820, durationSeconds: 540, categoryId: "26", daysAgo: 35, tags: ["루틴", "미라클모닝", "자기계발"] },
  // Shorts
  { title: "개발자 면접 꿀팁 #shorts", channelIdx: 0, viewCount: 8_900_000, likeCount: 520_000, commentCount: 12_000, durationSeconds: 45, categoryId: "27", daysAgo: 1, tags: ["shorts", "개발자", "면접"] },
  { title: "이 음식 진짜 맛있나? 리액션 #shorts", channelIdx: 1, viewCount: 15_000_000, likeCount: 890_000, commentCount: 32_000, durationSeconds: 30, categoryId: "24", daysAgo: 2, tags: ["shorts", "먹방", "리액션"] },
  { title: "30초 스트레칭으로 허리 통증 해결 #shorts", channelIdx: 5, viewCount: 6_200_000, likeCount: 280_000, commentCount: 8_500, durationSeconds: 35, categoryId: "26", daysAgo: 4, tags: ["shorts", "스트레칭", "건강"] },
  // Long-form
  { title: "프로게이머 은퇴 후 첫 일반인 대회 참가", channelIdx: 4, viewCount: 18_000_000, likeCount: 650_000, commentCount: 35_000, durationSeconds: 1850, categoryId: "20", daysAgo: 9, tags: ["게임", "프로게이머", "대회"] },
  { title: "유럽 배낭여행 2주 경비 총정리", channelIdx: 7, viewCount: 4_500_000, likeCount: 120_000, commentCount: 7_800, durationSeconds: 1320, categoryId: "22", daysAgo: 28, tags: ["유럽", "배낭여행", "경비"] },
  { title: "Next.js 14 완벽 가이드 (2시간 마스터)", channelIdx: 0, viewCount: 2_800_000, likeCount: 95_000, commentCount: 5_800, durationSeconds: 7200, categoryId: "27", daysAgo: 32, tags: ["Next.js", "프론트엔드", "튜토리얼"] },
  { title: "한국 래퍼 TOP 10 랭킹 (실력 기준)", channelIdx: 6, viewCount: 3_500_000, likeCount: 180_000, commentCount: 25_000, durationSeconds: 950, categoryId: "10", daysAgo: 16, tags: ["힙합", "래퍼", "랭킹"] },
  { title: "K-뷰티 루틴 외국인 반응 모음", channelIdx: 9, viewCount: 32_000_000, likeCount: 850_000, commentCount: 42_000, durationSeconds: 880, categoryId: "26", daysAgo: 4, tags: ["뷰티", "외국인반응", "스킨케어"] },
];

async function main() {
  console.log("🌱 Seeding database...");

  await prisma.video.deleteMany();
  await prisma.channel.deleteMany();

  await prisma.channel.createMany({
    data: CHANNELS.map((c) => ({
      id: c.id,
      title: c.title,
      thumbnailUrl: `https://yt3.ggpht.com/placeholder-${c.id}`,
      subscriberCount: BigInt(c.subscriberCount),
      videoCount: c.videoCount,
      totalViews: BigInt(c.totalViews),
    })),
  });

  const videos = RAW_VIDEOS.map((raw, idx) => {
    const channel = CHANNELS[raw.channelIdx];
    const publishedAt = new Date(Date.now() - raw.daysAgo * 86_400_000);
    const score = calculateOutlierScore(
      raw.viewCount,
      channel.totalViews,
      channel.videoCount,
      raw.likeCount,
      raw.commentCount,
      channel.subscriberCount,
      publishedAt.toISOString(),
    );
    const engRate = calculateEngagementRate(raw.viewCount, raw.likeCount, raw.commentCount);
    return {
      id: `seed_vid_${String(idx).padStart(3, "0")}`,
      title: raw.title,
      thumbnailUrl: `https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg`,
      channelId: channel.id,
      publishedAt,
      viewCount: BigInt(raw.viewCount),
      likeCount: BigInt(raw.likeCount),
      commentCount: BigInt(raw.commentCount),
      duration: buildDuration(raw.durationSeconds),
      durationSeconds: raw.durationSeconds,
      categoryId: raw.categoryId,
      tags: raw.tags,
      description: `${raw.title} - 샘플 시드 데이터`,
      outlierScore: score,
      outlierBadge: getOutlierBadge(score),
      engagementGrade: getEngagementGrade(engRate),
      engagementRate: engRate,
    };
  });

  await prisma.video.createMany({ data: videos });

  const channelCount = await prisma.channel.count();
  const videoCount = await prisma.video.count();
  console.log(`✅ Seeded ${channelCount} channels, ${videoCount} videos`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
