import { ImageResponse } from "next/og";
import { BrandIcon } from "@/lib/brand-icon";

/** App icons for the install manifest and browsers: /icon/192 and /icon/512. */
export function generateImageMetadata() {
  return [192, 512].map((px) => ({
    id: String(px),
    contentType: "image/png",
    size: { width: px, height: px },
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const px = Number(await id) === 192 ? 192 : 512;
  return new ImageResponse(<BrandIcon size={px} />, { width: px, height: px });
}
