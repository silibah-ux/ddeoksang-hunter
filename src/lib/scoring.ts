import type { OutlierBadge, EngagementGrade } from "@/types";

/**
 * Outlier Score v3
 *
 * 기준선(baseline):
 * - `baselineViews`가 주어지면 그 값(채널 최근 업로드 조회수의 중앙값)을 기준으로 배수를 계산.
 *   터진 영상 자신이 평균에 섞이거나 소수의 대박 영상이 평균을 끌어올리는 왜곡이 없다.
 * - 없으면 채널 전체 평균(총 조회수 / 영상 수)으로 대체한다.
 *
 * 보정:
 * 2. 영상 연식(age) 감쇠 → 최근 영상에 가산점
 * 3. 참여 보정에 로그 스케일 → 극단적 참여율의 과대평가 방지
 * 4. 채널 규모 보너스 → 소규모 채널의 아웃라이어에 가산점
 */
export function calculateOutlierScore(
  viewCount: number,
  channelTotalViews: number,
  channelVideoCount: number,
  likeCount: number,
  commentCount: number,
  subscriberCount?: number,
  publishedAt?: string,
  baselineViews?: number
): number {
  if (viewCount === 0) return 0;

  // 1. Base outlier ratio (채널 기준선 대비 조회수 배율)
  let baseline: number;
  if (baselineViews !== undefined && baselineViews > 0) {
    baseline = baselineViews;
  } else {
    if (channelVideoCount === 0 || channelTotalViews === 0) return 0;
    baseline = channelTotalViews / channelVideoCount;
  }
  const outlierRatio = viewCount / baseline;

  // 2. Engagement multiplier (로그 스케일로 극단값 억제)
  const likeRate = likeCount / viewCount;
  const commentRate = commentCount / viewCount;
  // log1p(x) = ln(1+x), 0일 때 0, 큰 값일수록 완만하게 증가
  const engagementMultiplier =
    Math.log1p(likeRate * 15) + Math.log1p(commentRate * 30);
  // 범위: 대략 0 ~ 1.5 (극단적 참여율에서도 과도하게 올라가지 않음)

  // 3. Recency bonus (최근 영상에 가산점)
  let recencyBonus = 1.0;
  if (publishedAt) {
    const daysOld = (Date.now() - new Date(publishedAt).getTime()) / 86400000;
    if (daysOld <= 7) recencyBonus = 1.3;        // 7일 이내: +30%
    else if (daysOld <= 30) recencyBonus = 1.15;  // 30일 이내: +15%
    else if (daysOld <= 90) recencyBonus = 1.05;  // 90일 이내: +5%
    else if (daysOld > 365) recencyBonus = 0.85;  // 1년 이상: -15%
  }

  // 4. Small channel bonus (소규모 채널 아웃라이어에 가산점)
  let channelBonus = 1.0;
  if (subscriberCount !== undefined && subscriberCount > 0) {
    if (subscriberCount < 1000) channelBonus = 1.3;        // 1K 미만: +30%
    else if (subscriberCount < 10000) channelBonus = 1.15;  // 10K 미만: +15%
    else if (subscriberCount < 100000) channelBonus = 1.05; // 100K 미만: +5%
    // 100K 이상: 보너스 없음
  }

  // 5. Final score
  const raw = outlierRatio * (1 + engagementMultiplier) * recencyBonus * channelBonus;
  return Math.round(raw * 10) / 10;
}

export function getOutlierBadge(score: number): OutlierBadge {
  if (score >= 100) return "MEGA";
  if (score >= 50) return "HIGH";
  if (score >= 25) return "GOOD";
  return "AVG";
}

/**
 * Engagement Rate — 시청자 참여도
 * (좋아요 + 댓글×2) / 조회수
 * 댓글은 좋아요보다 적극적인 참여이므로 2배 가중
 */
export function calculateEngagementRate(
  viewCount: number,
  likeCount: number,
  commentCount: number
): number {
  if (viewCount === 0) return 0;
  return Math.round(((likeCount + commentCount * 2) / viewCount) * 10000) / 100;
}

/**
 * 광고/프로모션 영상 감지
 * 조회수는 높지만 참여율이 비정상적으로 낮은 영상
 */
export function isSuspectedAd(
  viewCount: number,
  likeCount: number,
  commentCount: number
): boolean {
  if (viewCount < 1000) return false;
  const rate = ((likeCount + commentCount * 2) / viewCount) * 100;
  return rate < 0.3;
}

export function getEngagementGrade(engagementRate: number): EngagementGrade {
  if (engagementRate >= 15) return "S";
  if (engagementRate >= 10) return "A+";
  if (engagementRate >= 5) return "A";
  if (engagementRate >= 2) return "B";
  return "C";
}
