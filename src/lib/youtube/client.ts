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

export class QuotaExceededError extends YouTubeAPIError {
  constructor(message = "YouTube Data API daily quota exhausted") {
    super(403, message);
    this.name = "QuotaExceededError";
  }
}

function isQuotaErrorBody(body: string): boolean {
  try {
    const parsed = JSON.parse(body);
    const reason = parsed?.error?.errors?.[0]?.reason;
    return reason === "quotaExceeded" || reason === "dailyLimitExceeded";
  } catch {
    return false;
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

  if (response.ok) {
    return response.json();
  }

  const errorBody = await response.text();
  const primaryQuotaHit = response.status === 403 && isQuotaErrorBody(errorBody);

  if (primaryQuotaHit && process.env.YOUTUBE_API_KEY_BACKUP) {
    const backupParams = new URLSearchParams({
      ...params,
      key: process.env.YOUTUBE_API_KEY_BACKUP,
    });
    const backupResponse = await fetch(
      `${YOUTUBE_API_BASE}/${endpoint}?${backupParams}`,
      { headers: { Accept: "application/json" } }
    );
    if (backupResponse.ok) {
      return backupResponse.json();
    }
    const backupBody = await backupResponse.text();
    if (backupResponse.status === 403 && isQuotaErrorBody(backupBody)) {
      throw new QuotaExceededError(
        "Both primary and backup YouTube API keys are quota-exhausted"
      );
    }
    throw new YouTubeAPIError(
      backupResponse.status,
      `Backup YouTube API error (${backupResponse.status}): ${backupBody}`
    );
  }

  if (primaryQuotaHit) {
    throw new QuotaExceededError();
  }

  throw new YouTubeAPIError(
    response.status,
    `YouTube API error (${response.status}): ${errorBody}`
  );
}
