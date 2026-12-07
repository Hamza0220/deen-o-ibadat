import { ImageResponse } from "next/og";
import { BrandIcon } from "@/lib/brand-icon";

/** Home screen icon on iPhone and iPad (iOS adds its own rounded corners). */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<BrandIcon size={180} />, size);
}
