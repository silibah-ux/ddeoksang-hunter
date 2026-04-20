import { NextResponse } from "next/server";
import { findMockVideo } from "@/lib/mock-data";

function shouldUseMockData(): boolean {
  return (
    process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true" ||
    !process.env.YOUTUBE_API_KEY
  );
}

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    if (shouldUseMockData()) {
      const video = findMockVideo(id);
      if (!video) {
        return NextResponse.json(
          { error: "Video not found" },
          { status: 404 }
        );
      }
      return NextResponse.json(video);
    }

    // TODO: Implement real YouTube API single video lookup
    return NextResponse.json(
      { error: "Real API not yet implemented" },
      { status: 501 }
    );
  } catch (error) {
    console.error("Video detail error:", error);
    return NextResponse.json(
      { error: "Failed to get video details" },
      { status: 500 }
    );
  }
}
