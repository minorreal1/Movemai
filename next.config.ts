import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // หมายเหตุ: ปิด cacheComponents / partialPrefetching ไว้ เพราะหน้าเกมทั้งหมดอยู่หลังการล็อกอิน
  // ฝั่ง client และดึงข้อมูลผ่าน API (ไม่มีส่วนที่ได้ประโยชน์จาก static shell)
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Keep direct mode links stable. Each public mode is independently loaded.
  // The legacy non-public game providers remain off; /play is now the public map.
  async rewrites() {
    return { beforeFiles: [
      { source: "/buddy-room", destination: "/relay/buddy-room/index.html" },
      { source: "/move-quest", destination: "/relay/quest.html" },
      { source: "/play", destination: "/relay/quest.html" },
      { source: "/move-match", destination: "/relay/match.html" },
      { source: "/prompt-move", destination: "/relay/warmup.html" },
      { source: "/move-play", destination: "/relay/arcade/index.html" },
    ], afterFiles: [], fallback: [] };
  },
  async headers() {
    return [
      { source: "/:path*", headers: [
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ] },
      ...["/move-quest", "/play", "/relay/quest.html"].map(source => ({ source, headers: [
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
      ] })),
      ...["/move-play", "/relay/arcade/index.html"].map(source => ({ source, headers: [
        { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
      ] })),
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
