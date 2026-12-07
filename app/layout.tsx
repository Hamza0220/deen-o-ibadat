import type { Metadata, Viewport } from "next";
import { Amiri_Quran, Cormorant_Garamond, Montserrat, Noto_Nastaliq_Urdu } from "next/font/google";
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

export const metadata: Metadata = {
  title: {
    default: "Deen o Ibadat: understand every night of Ramadan",
    template: "%s · Deen o Ibadat",
  },
  description:
    "A free, ad-free Ramadan and Quran companion. Understand tonight's Taraweeh recitation before you pray, share iftar with your community, and ask volunteer teachers.",
  applicationName: "Deen o Ibadat",
};

export const viewport: Viewport = {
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
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
