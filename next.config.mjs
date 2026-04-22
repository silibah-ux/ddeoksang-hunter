/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "yt3.ggpht.com" },
      { protocol: "https", hostname: "img.youtube.com" },
    ],
  },

  // 보안 헤더 (모든 응답에 적용)
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // Clickjacking 방지
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // MIME 스니핑 방지
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Referrer 정보 제한
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Permissions Policy (불필요한 브라우저 API 차단)
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
