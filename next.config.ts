import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Content Security Policy. The browser only ever talks to:
 * - this site (pages, API routes, next/font files),
 * - verses.quran.foundation for the mushaf fonts (loaded with FontFace in components/quran/MushafPage.tsx),
 * - verses.quran.com and mirrors.quranicaudio.com for ayah-by-ayah recitation audio (lib/quran/tonight.ts, audioUrl),
 *   and download.quranicaudio.com for whole-surah recitation files (lib/quran/surah-audio.ts),
 *   all as Quran Foundation's API gives them.
 * Quran Foundation API, Supabase, Upstash, Qaf and jsDelivr are called only from the server, so they are not listed.
 *
 * Scripts keep 'unsafe-inline' because the pages are static / partially prerendered (cacheComponents) and the
 * layout has two small inline scripts (theme, install prompt). Nonces would force every page to render per request
 * (see node_modules/next/dist/docs/app/guides/content-security-policy.md). Even so, this policy blocks scripts,
 * frames and plugins from any other site, stops the App being framed, and limits where data can be sent.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self' data: https://verses.quran.foundation",
  "media-src 'self' https://verses.quran.com https://download.quranicaudio.com https://mirrors.quranicaudio.com https://everyayah.com",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  // In development the site runs on plain http://localhost; upgrading would break it.
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    // Location is used for prayer times, motion sensors for the Qibla compass, the microphone for the Qaida tutor
    // (the recording stays in the page, never sent); everything else is switched off.
    key: "Permissions-Policy",
    value:
      "geolocation=(self), accelerometer=(self), gyroscope=(self), magnetometer=(self), camera=(), microphone=(self), " +
      "payment=(), usb=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
