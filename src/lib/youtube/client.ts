const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";

export class YouTubeAPIError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = "YouTubeAPIError";
  }
}

export async function youtubeGet<T>(
  endpoint: string,
  params: Record<string, string>
): Promise<T> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    throw new YouTubeAPIError(500, "YouTube API key is not configured");
  }

  const searchParams = new URLSearchParams({ ...params, key: apiKey });
  const url = `${YOUTUBE_API_BASE}/${endpoint}?${searchParams}`;

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    const errorBody = await response.text();
    // Try backup API key on quota exceeded
    if (response.status === 403 && process.env.YOUTUBE_API_KEY_BACKUP) {
      const backupParams = new URLSearchParams({
        ...params,
        key: process.env.YOUTUBE_API_KEY_BACKUP,
      });
      const backupUrl = `${YOUTUBE_API_BASE}/${endpoint}?${backupParams}`;
      const backupResponse = await fetch(backupUrl);
      if (backupResponse.ok) {
        return backupResponse.json();
      }
    }
    throw new YouTubeAPIError(
      response.status,
      `YouTube API error (${response.status}): ${errorBody}`
    );
  }

  return response.json();
}
