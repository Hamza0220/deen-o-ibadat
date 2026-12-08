import type { CSSProperties } from "react";

/**
 * Siraj the Lantern, Noor World's guide (no face). Used beside the next stage on the map, in the guided tour
 * and on the Noor World cards in the app. Original SVG art.
 */
export function Siraj({
  className,
  style,
  gradientId = "siraj-light",
}: {
  className?: string;
  style?: CSSProperties;
  /** Unique per page when more than one lantern is drawn */
  gradientId?: string;
}) {
  return (
    <svg viewBox="0 0 48 64" aria-hidden className={className} style={style}>
      <defs>
        <radialGradient id={gradientId}>
          <stop offset="0" stopColor="#fffbe0" />
          <stop offset="0.5" stopColor="#ffd56b" stopOpacity="0.85" />
          <stop offset="1" stopColor="#f5c451" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="kw-flicker" cx="24" cy="38" r="24" fill={`url(#${gradientId})`} />
      <path d="M24 2a5 5 0 0 1 5 5h-10a5 5 0 0 1 5-5Z" fill="#3cc6b4" />
      <rect x="12" y="8" width="24" height="7" rx="3.5" fill="#3cc6b4" />
      <rect x="14" y="15" width="20" height="30" rx="8" fill="#fff1b8" fillOpacity="0.55" stroke="#f5c451" strokeWidth="2.5" />
      <ellipse className="kw-flicker" cx="24" cy="31" rx="4" ry="7" fill="#fffbe0" />
      <rect x="12" y="45" width="24" height="7" rx="3.5" fill="#3cc6b4" />
    </svg>
  );
}
