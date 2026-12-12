import type { Metadata, Viewport } from "next";
import { Amiri_Quran, Cormorant_Garamond, Montserrat, Noto_Nastaliq_Urdu } from "next/font/google";
import { OfflineSupport } from "@/components/app/OfflineSupport";
import { INSTALL_CAPTURE_SCRIPT } from "@/lib/install";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

// Body text: clean, premium sans (from the ui-ux-pro-max design system)
const body = Montserrat({
  variable: "--nf-body",
  subsets: ["latin"],
  display: "swap",
});

// Headings: elegant serif with a classical, scholarly feel
const display = Cormorant_Garamond({
  variable: "--nf-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

// Quran text: a dedicated Quran typeface. Not preloaded on every page;
// it is only downloaded when Quran text is actually shown.
const quran = Amiri_Quran({
  variable: "--nf-quran",
  subsets: ["arabic"],
  weight: "400",
  display: "swap",
  preload: false,
});

// Urdu translation: Nastaliq script, also loaded only when used
const urdu = Noto_Nastaliq_Urdu({
  variable: "--nf-urdu",
  subsets: ["arabic"],
  display: "swap",
  preload: false,
});

const siteOrigin =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: {
    default: "Deen o Ibadat: understand every night of Ramadan",
    template: "%s · Deen o Ibadat",
  },
  description:
    "A free, ad-free Ramadan and Quran companion. Understand tonight's Taraweeh recitation before you pray, share iftar with your community, and ask volunteer teachers.",
  applicationName: "Deen o Ibadat",
  openGraph: {
    type: "website",
    siteName: "Deen o Ibadat",
    title: "Deen o Ibadat: understand every night of Ramadan",
    description:
      "A free, ad-free Ramadan and Quran companion. Mushaf in 6 layouts with word meanings & tafsir, Tonight's Taraweeh prep, 30-day Sehri & Iftar timetable, community Iftar Table, and volunteer teachers.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Deen o Ibadat: understand every night of Ramadan",
    description:
      "Free, ad-free Ramadan and Quran companion: 6 Mushaf layouts, Tonight's Taraweeh, 30-day Sehri & Iftar timetable, community Iftar Table, and volunteer teachers.",
  },
  // Opened from the home screen, it runs full screen like an installed app.
  appleWebApp: { capable: true, title: "Deen o Ibadat", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  // Lets the bottom tab bar sit above the iPhone home indicator (safe-area insets).
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3eee4" },
    { media: "(prefers-color-scheme: dark)", color: "#11151e" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${body.variable} ${display.variable} ${quran.variable} ${urdu.variable} h-full`}
    >
      <head>
        {/* Applies the saved theme and text size before the first paint (no flash). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {/* Keeps the browser's "install app" offer until the Install button asks for it. */}
        <script dangerouslySetInnerHTML={{ __html: INSTALL_CAPTURE_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <OfflineSupport />
        {children}
      </body>
    </html>
  );
}
