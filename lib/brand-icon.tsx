/**
 * The app icon (home screen, install prompt), drawn for next/og ImageResponse.
 * Same mihrab-and-lamp mark as <LogoMark>, gold on the night background,
 * kept inside the middle 60% so Android can crop it to any shape (maskable).
 */

const MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
<defs>
<linearGradient id="g" x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="#F6DC97"/><stop offset="0.45" stop-color="#E2B04A"/><stop offset="1" stop-color="#B97F21"/>
</linearGradient>
<radialGradient id="glow" cx="24" cy="27" r="7" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="#F6DC97" stop-opacity="0.9"/><stop offset="1" stop-color="#E2B04A" stop-opacity="0"/>
</radialGradient>
</defs>
<path d="M8 44V22.5C8 13.6 14.9 7.2 24 4c9.1 3.2 16 9.6 16 18.5V44" stroke="url(#g)" stroke-width="1.8" stroke-linecap="round"/>
<path d="M13 44V24c0-6.1 4.4-10.8 11-13.4C30.6 13.2 35 17.9 35 24v20" stroke="url(#g)" stroke-width="1.1" stroke-linecap="round" opacity="0.55"/>
<path d="M24 10.8V18.5" stroke="url(#g)" stroke-width="1.1" stroke-linecap="round"/>
<circle cx="24" cy="27" r="7" fill="url(#glow)"/>
<path d="M21.2 18.5h5.6" stroke="url(#g)" stroke-width="1.6" stroke-linecap="round"/>
<path d="M20 20.5h8l-1.6 9.2a2.4 2.4 0 0 1-2.4 2h0a2.4 2.4 0 0 1-2.4-2L20 20.5Z" stroke="url(#g)" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M6 44h36" stroke="url(#g)" stroke-width="1.8" stroke-linecap="round"/>
</svg>`;

export const MARK_URI = `data:image/svg+xml;utf8,${encodeURIComponent(MARK_SVG)}`;

/** Night background of the app (dark theme --bg). */
export const ICON_BACKGROUND = "#11151e";

/** JSX for ImageResponse: the mark centred on a square of `size` px. */
export function BrandIcon({ size }: { size: number }) {
  const mark = Math.round(size * 0.6);
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: `radial-gradient(circle at 50% 45%, #1f2638 0%, ${ICON_BACKGROUND} 70%)`,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img> only */}
      <img src={MARK_URI} width={mark} height={mark} alt="" />
    </div>
  );
}
