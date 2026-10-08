/**
 * Whether API routes should serve mock data instead of calling YouTube.
 *
 * - Explicit opt-in (NEXT_PUBLIC_USE_MOCK_DATA=true) always wins.
 * - A missing YOUTUBE_API_KEY falls back to mock data only outside production,
 *   so local dev works without a key. In production a missing key must surface
 *   as an error; silently serving fake data would hide a misconfigured deploy.
 */
export function shouldUseMockData(): boolean {
  if (process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true") return true;
  return !process.env.YOUTUBE_API_KEY && process.env.NODE_ENV !== "production";
}
