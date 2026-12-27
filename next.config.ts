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
    return [
      { source: "/", headers: coopHeader },
      { source: "/login", headers: coopHeader },
      { source: "/register", headers: coopHeader },
    ];
  },
};

export default nextConfig;
