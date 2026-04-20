/**
 * Cron 수집용 시드 키워드
 * Phase 2 A안: 매일 1회 실행, 10개 키워드 × 100 quota = 1,000 quota/day
 */
export interface SeedKeyword {
  keyword: string;
  category: string; // 표시용 카테고리
  emoji: string;
}

export const SEED_KEYWORDS: SeedKeyword[] = [
  { keyword: "먹방", category: "Food", emoji: "🍜" },
  { keyword: "코딩", category: "Tech", emoji: "💻" },
  { keyword: "여행", category: "Travel", emoji: "✈️" },
  { keyword: "K-POP", category: "Music", emoji: "🎵" },
  { keyword: "게임", category: "Gaming", emoji: "🎮" },
  { keyword: "뷰티", category: "Beauty", emoji: "💄" },
  { keyword: "운동", category: "Fitness", emoji: "💪" },
  { keyword: "브이로그", category: "Vlog", emoji: "📹" },
  { keyword: "주식", category: "Finance", emoji: "📈" },
  { keyword: "요리", category: "Food", emoji: "🍳" },
];

/** 수집 기준: Outlier Score가 이 값 이상인 영상만 저장 */
export const COLLECTION_MIN_SCORE = 20;

/** 수집 대상 국가 (Phase 2에서는 한국만) */
export const COLLECTION_REGION = "KR";
