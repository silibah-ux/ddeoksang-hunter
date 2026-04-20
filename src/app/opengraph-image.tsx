import { ImageResponse } from "next/og";

// Route metadata
export const runtime = "edge";
export const alt = "떡상헌터 — 유튜브 떡상 영상 발굴기";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background:
            "linear-gradient(135deg, #0a0a0e 0%, #1a0a14 50%, #0a0a0e 100%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        {/* Background glow */}
        <div
          style={{
            position: "absolute",
            top: "30%",
            left: "40%",
            width: 600,
            height: 600,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(255,45,85,0.2) 0%, rgba(255,45,85,0) 70%)",
          }}
        />

        {/* Logo (big) */}
        <svg width="180" height="180" viewBox="0 0 32 32" style={{ marginBottom: 40 }}>
          <circle cx="13" cy="19" r="11" fill="#ffffff" fillOpacity="0.1" />
          <circle cx="13" cy="19" r="8" fill="#ffffff" fillOpacity="0.08" />
          <circle cx="13" cy="19" r="5" fill="#FF2D55" />
          <circle cx="13" cy="19" r="1.8" fill="#ffffff" />
          <path
            d="M18 14 L28 4"
            stroke="#FF2D55"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M22 4 L28 4 L28 10"
            stroke="#FF2D55"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>

        {/* Title */}
        <div
          style={{
            fontSize: 120,
            fontWeight: 900,
            color: "white",
            letterSpacing: "-0.04em",
            display: "flex",
            gap: 0,
          }}
        >
          <span>떡상</span>
          <span style={{ color: "#FF2D55" }}>헌터</span>
        </div>

        {/* Subtitle */}
        <div
          style={{
            fontSize: 32,
            color: "rgba(255,255,255,0.55)",
            marginTop: 24,
            letterSpacing: "-0.02em",
          }}
        >
          구독자 대비 폭발한 유튜브 영상을 찾아드립니다
        </div>

        {/* Badge */}
        <div
          style={{
            position: "absolute",
            bottom: 50,
            fontSize: 22,
            color: "rgba(255,45,85,0.8)",
            fontWeight: 700,
            letterSpacing: "0.1em",
          }}
        >
          🎯 AI-POWERED OUTLIER DISCOVERY
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
