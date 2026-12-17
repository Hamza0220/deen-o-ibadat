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
 *
 * Grown-up pages also allow ThriveDesk (*.thrivedesk.com), the "Help and feedback" chat (components/support/
 * SupportChat.tsx), and YouTube's no-cookie player for the Asma-ul-Husna video on /names (components/names/
 * NamesVideo.tsx). Noor World (/kids) and Asaan mode (/asaan) keep the strict policy: no chat or video there.
 */
const THRIVEDESK = "https://*.thrivedesk.com";
const YOUTUBE = "https://www.youtube-nocookie.com";

function policy(chat: boolean): string {
  const extra = (sources: string) => (chat ? ` ${sources}` : "");
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${extra(THRIVEDESK)}`,
    `style-src 'self' 'unsafe-inline'${extra(THRIVEDESK)}`,
    // ThriveDesk shows the team's avatars from Gravatar
    `img-src 'self' blob: data:${extra(`${THRIVEDESK} https://www.gravatar.com https://secure.gravatar.com`)}`,
    `font-src 'self' data: https://verses.quran.foundation${extra(THRIVEDESK)}`,
    // blob: is a child's own reading in the Qaida, recorded and played back on the device (never uploaded)
    "media-src 'self' blob: https://verses.quran.com https://download.quranicaudio.com https://mirrors.quranicaudio.com https://everyayah.com",
    // The chat's live socket is wss:// on the https site; on http://localhost in development it is ws://.
    // verses.quran.foundation lets the service worker cache mushaf fonts for offline reading (up to 7 days).
    `connect-src 'self' https://verses.quran.foundation${extra(`${THRIVEDESK} wss://*.thrivedesk.com${isDev ? " ws://*.thrivedesk.com" : ""}`)}`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // The names page can play eAlim's Asma-ul-Husna video, from YouTube's no-cookie player, once it is pressed
    chat ? `frame-src ${THRIVEDESK} ${YOUTUBE}` : "frame-src 'none'",
    "frame-ancestors 'none'",
    // In development the site runs on plain http://localhost; upgrading would break it.
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

/** For Noor World and Asaan mode: no third-party chat */
const strictCsp = policy(false);

const securityHeaders = [
  { key: "Content-Security-Policy", value: policy(true) },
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
    // When two entries set the same header, the later one wins: the strict CSP replaces the chat one for children
    // and Asaan mode.
    const strict = [{ key: "Content-Security-Policy", value: strictCsp }];
    return [
      { source: "/(.*)", headers: securityHeaders },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] },
      { source: "/kids", headers: strict },
      { source: "/kids/:path*", headers: strict },
      { source: "/asaan", headers: strict },
      { source: "/asaan/:path*", headers: strict },
    ];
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
