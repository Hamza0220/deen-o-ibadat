import type { MetadataRoute } from "next";
import { ICON_BACKGROUND } from "@/lib/brand-icon";

/** Lets phones install Deen o Ibadat to the home screen and open it full screen, like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/dashboard",
    name: "Deen o Ibadat",
    short_name: "Deen o Ibadat",
    description:
      "Free, ad-free Ramadan and Quran companion: mushaf with Urdu translation, prayer times, hadith of the day and more.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: ICON_BACKGROUND,
    theme_color: ICON_BACKGROUND,
    lang: "ur",
    categories: ["books", "education", "lifestyle"],
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Quran", url: "/quran" },
      { name: "Tonight's Taraweeh", url: "/tonight" },
      { name: "Hadith of the day", url: "/hadith" },
    ],
  };
}
