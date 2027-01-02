import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { formats: ["image/avif", "image/webp"] },
  env: {
    NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY:
      process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY ||
      process.env.CLOUDFLARE_TURNSTILE_SITE_KEY ||
      "",
  },
  async headers() {
    const coopHeader = [
      {
        key: "Cross-Origin-Opener-Policy",
        value: "same-origin-allow-popups",
      },
    ];
    const staticCacheHeader = [
      {
        key: "Cache-Control",
        value: "public, max-age=31536000, immutable",
      },
    ];
    return [
      { source: "/", headers: coopHeader },
      { source: "/login", headers: coopHeader },
      { source: "/register", headers: coopHeader },
      { source: "/assets/:path*", headers: staticCacheHeader },
      { source: "/mascot/:path*", headers: staticCacheHeader },
    ];
  },
};

export default nextConfig;
