import type { CSSProperties } from "react";

/**
 * Shared scenery for Noor World: a starry night and the dawn valley. Original SVG and CSS art.
 * Star positions come from a fixed seed, so server and client draw the same sky.
 */

type Star = { x: number; y: number; r: number; delay: number; time: number };

function seededStars(count: number, seed: number): Star[] {
  let s = seed;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => ({
    x: rand() * 100,
    y: rand() * 100,
    r: 0.8 + rand() * 1.8,
    delay: rand() * 4,
    time: 2.2 + rand() * 3,
  }));
}

const NIGHT_STARS = seededStars(70, 7);

export function Stars({ className, count = 70 }: { className?: string; count?: number }) {
  return (
    <div className={className} aria-hidden>
      {NIGHT_STARS.slice(0, count).map((star, i) => (
        <span
          key={i}
          className="kw-twinkle absolute rounded-full bg-[#fff6d8]"
          style={
            {
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: star.r * 2,
              height: star.r * 2,
              boxShadow: `0 0 ${star.r * 4}px rgba(255, 236, 170, 0.8)`,
              "--td": `${star.delay}s`,
              "--tw": `${star.time}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** The dawn valley that appears when the light of the Gate pours out. */
export function DawnValley({ className }: { className?: string }) {
  return (
    <div className={`kw-dawn-sky ${className ?? ""}`} aria-hidden>
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
        <defs>
          <radialGradient id="dawn-sun" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fff7d6" />
            <stop offset="0.35" stopColor="#ffd27a" stopOpacity="0.8" />
            <stop offset="1" stopColor="#ffb36b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="dawn-river" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff1b8" stopOpacity="0.9" />
            <stop offset="1" stopColor="#f5c451" stopOpacity="0.4" />
          </linearGradient>
        </defs>
        <circle cx="200" cy="205" r="120" fill="url(#dawn-sun)" />
        <path d="M0 215Q60 170 120 196T250 186T400 200V300H0Z" fill="#8d6aa8" opacity="0.75" />
        <path d="M0 238Q80 205 160 226T300 218T400 230V300H0Z" fill="#6c4f8e" />
        <g className="kw-float" style={{ animationDuration: "6s" }}>
          <ellipse cx="78" cy="168" rx="18" ry="5" fill="#ffb86b" />
          <path d="M60 168Q64 182 78 186Q92 182 96 168Z" fill="#5b4380" />
        </g>
        <g className="kw-float" style={{ animationDuration: "7s", animationDelay: "-2s" }}>
          <ellipse cx="320" cy="160" rx="22" ry="6" fill="#3cc6b4" />
          <path d="M298 160Q303 177 320 182Q337 177 342 160Z" fill="#5b4380" />
        </g>
        <g className="kw-float" style={{ animationDuration: "5.5s", animationDelay: "-1s" }}>
          <ellipse cx="250" cy="132" rx="12" ry="3.5" fill="#f39bb0" />
          <path d="M238 132Q241 142 250 145Q259 142 262 132Z" fill="#5b4380" />
        </g>
        <path d="M200 300Q180 270 205 252T196 226" fill="none" stroke="url(#dawn-river)" strokeWidth="10" strokeLinecap="round" />
        <path d="M0 262Q100 240 200 258T400 252V300H0Z" fill="#3b2a5c" />
      </svg>
    </div>
  );
}
