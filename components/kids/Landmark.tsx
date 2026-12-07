import { useId, type ReactNode } from "react";
import type { Landmark as LandmarkKind } from "@/lib/kids/islands";

/**
 * A floating clay island with its landmark: original SVG art, drawn here. Buildings, nature and light only:
 * no people, faces, prophets or angels (kids-world-plan.md §6.3).
 */

const CREAM = "#fff4dc";
const GOLD = "#f5c451";
const DEEP = "#2a2350";

type Ids = { shine: string; glow: string; shade: string };

function drawings(kind: LandmarkKind, hue: string, ids: Ids): ReactNode {
  const shine = `url(#${ids.shine})`;
  const glow = `url(#${ids.glow})`;
  switch (kind) {
    case "door":
      return (
        <>
          <circle cx="80" cy="68" r="38" fill={glow} opacity="0.7" />
          <path d="M50 106V62Q50 32 80 24Q110 32 110 62V106Z" fill={CREAM} />
          <path d="M50 106V62Q50 32 80 24Q110 32 110 62V106Z" fill={shine} />
          <path d="M59 106V64Q59 41 80 35Q101 41 101 64V106Z" fill={GOLD} />
          <path d="M59 106V64Q59 41 80 35Q101 41 101 64V106Z" fill={glow} />
          <path d="M80 47l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#fff9e8" />
        </>
      );
    case "dome":
      return (
        <>
          <rect x="50" y="80" width="60" height="27" rx="4" fill={CREAM} />
          <path d="M44 83Q44 42 80 37Q116 42 116 83Z" fill={hue} />
          <path d="M44 83Q44 42 80 37Q116 42 116 83Z" fill={shine} />
          {[
            [62, 66],
            [74, 54],
            [92, 60],
            [100, 74],
            [84, 72],
            [68, 78],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2" fill="#fff9e8" />
          ))}
          <rect x="78.5" y="24" width="3" height="14" fill={GOLD} />
          <path d="M80 12l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill={GOLD} />
          <rect x="62" y="88" width="12" height="19" rx="6" fill={DEEP} />
          <rect x="86" y="88" width="12" height="19" rx="6" fill={DEEP} />
        </>
      );
    case "tower":
      return (
        <>
          <circle cx="80" cy="36" r="26" fill={glow} />
          <path d="M66 107L69 48H91L94 107Z" fill={CREAM} />
          <path d="M66 107L69 48H91L94 107Z" fill={shine} />
          <rect x="76" y="62" width="8" height="12" rx="4" fill={DEEP} />
          <rect x="76" y="84" width="8" height="12" rx="4" fill={DEEP} />
          <rect x="65" y="44" width="30" height="5" rx="2" fill={hue} />
          <rect x="69" y="27" width="22" height="18" rx="5" fill={GOLD} />
          <path d="M64 28L80 12L96 28Z" fill={hue} />
          <path d="M64 28L80 12L96 28Z" fill={shine} />
        </>
      );
    case "pillars":
      return (
        <>
          <rect x="38" y="96" width="84" height="11" rx="3" fill={CREAM} />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <rect x={44 + i * 16} y="60" width="8" height="37" rx="2" fill={CREAM} />
              <rect x={42 + i * 16} y="58" width="12" height="5" rx="2" fill={hue} />
            </g>
          ))}
          <path d="M34 59L80 32L126 59Z" fill={hue} />
          <path d="M34 59L80 32L126 59Z" fill={shine} />
          <circle cx="80" cy="49" r="4" fill={GOLD} />
        </>
      );
    case "trees":
      return (
        <>
          {[
            [48, 92, 13],
            [80, 88, 15],
            [112, 92, 13],
            [62, 72, 12],
            [98, 72, 12],
            [80, 56, 13],
          ].map(([x, y, r]) => (
            <g key={`${x}-${y}`}>
              <rect x={x - 2} y={y + r - 4} width="4" height="12" rx="2" fill="#8a5a33" />
              <circle cx={x} cy={y} r={r} fill={hue} />
              <circle cx={x} cy={y} r={r} fill={shine} />
            </g>
          ))}
        </>
      );
    case "mountain":
      return (
        <>
          <path d="M28 107L70 30L90 60L104 44L134 107Z" fill={hue} />
          <path d="M28 107L70 30L90 60L104 44L134 107Z" fill={shine} />
          <path d="M60 48L70 30L80 46L74 44L68 50Z" fill={CREAM} />
          <path d="M52 104Q74 92 64 80T84 62" fill="none" stroke={GOLD} strokeWidth="3" strokeDasharray="4 4" strokeLinecap="round" />
          <rect x="48" y="90" width="9" height="12" rx="2" fill={CREAM} />
          <rect x="66" y="72" width="9" height="12" rx="2" fill={CREAM} />
          <rect x="82" y="56" width="9" height="12" rx="2" fill={CREAM} />
        </>
      );
    case "green-dome":
      return (
        <>
          <rect x="48" y="78" width="58" height="29" rx="3" fill={CREAM} />
          <path d="M54 80Q54 46 77 41Q100 46 100 80Z" fill="#3fae6a" />
          <path d="M54 80Q54 46 77 41Q100 46 100 80Z" fill={shine} />
          <rect x="75.5" y="28" width="3" height="14" fill={GOLD} />
          <path d="M83 22a7 7 0 1 1-6-9a5.5 5.5 0 1 0 6 9Z" fill={GOLD} />
          <rect x="110" y="40" width="10" height="67" rx="2" fill={CREAM} />
          <path d="M108 41L115 24L122 41Z" fill={hue} />
          <rect x="66" y="88" width="22" height="19" rx="10" fill={DEEP} />
        </>
      );
    case "village":
      return (
        <>
          {[
            [42, 80, 26],
            [80, 70, 30],
            [118, 80, 26],
          ].map(([x, y, w], i) => (
            <g key={i}>
              <rect x={x - w / 2} y={y} width={w} height={107 - y} rx="3" fill={CREAM} />
              <path d={`M${x - w / 2 - 4} ${y + 2}L${x} ${y - w * 0.6}L${x + w / 2 + 4} ${y + 2}Z`} fill={hue} />
              <path d={`M${x - w / 2 - 4} ${y + 2}L${x} ${y - w * 0.6}L${x + w / 2 + 4} ${y + 2}Z`} fill={shine} />
              <rect x={x - 5} y="91" width="10" height="16" rx="5" fill={GOLD} />
            </g>
          ))}
          <circle cx="80" cy="96" r="20" fill={glow} opacity="0.6" />
        </>
      );
    case "book":
      return (
        <>
          <circle cx="80" cy="58" r="40" fill={glow} />
          <path d="M60 107L100 76M100 107L60 76" stroke="#8a5a33" strokeWidth="6" strokeLinecap="round" />
          <path d="M80 82Q62 72 40 76V48Q62 44 80 54Z" fill={CREAM} />
          <path d="M80 82Q98 72 120 76V48Q98 44 80 54Z" fill={CREAM} />
          <path d="M80 54V82" stroke={hue} strokeWidth="3" />
          {[0, 1, 2].map((i) => (
            <g key={i} stroke="#d9c49a" strokeWidth="2" strokeLinecap="round">
              <path d={`M48 ${58 + i * 6}Q62 ${55 + i * 6} 74 ${60 + i * 6}`} fill="none" />
              <path d={`M86 ${60 + i * 6}Q98 ${55 + i * 6} 112 ${58 + i * 6}`} fill="none" />
            </g>
          ))}
        </>
      );
    case "garden":
      return (
        <>
          <path d="M22 104Q52 94 80 104T140 102" fill="none" stroke="#7fe3ff" strokeWidth="6" strokeLinecap="round" />
          {[
            [52, 66],
            [108, 62],
          ].map(([x, y]) => (
            <g key={x}>
              <rect x={x - 3} y={y + 14} width="6" height="22" rx="3" fill="#8a5a33" />
              <circle cx={x} cy={y} r="22" fill={hue} />
              <circle cx={x} cy={y} r="22" fill={shine} />
              <circle cx={x - 8} cy={y - 2} r="4" fill={GOLD} />
              <circle cx={x + 7} cy={y + 6} r="4" fill="#f39bb0" />
              <circle cx={x + 4} cy={y - 10} r="4" fill={GOLD} />
            </g>
          ))}
          <circle cx="80" cy="84" r="9" fill="#ff9ec4" />
          <circle cx="80" cy="84" r="4" fill={GOLD} />
        </>
      );
    case "lighthouse":
      return (
        <>
          <path d="M84 30L152 8V52Z" fill={GOLD} opacity="0.35" />
          <path d="M68 107L72 44H88L92 107Z" fill={CREAM} />
          <path d="M70.5 70H89.5L90.6 82H69.4Z" fill={hue} />
          <path d="M69 94H91L92 107H68Z" fill={hue} />
          <rect x="70" y="26" width="20" height="18" rx="4" fill={GOLD} />
          <circle cx="80" cy="35" r="14" fill={glow} />
          <path d="M66 27L80 14L94 27Z" fill={hue} />
          <path d="M66 27L80 14L94 27Z" fill={shine} />
        </>
      );
    case "tent":
      return (
        <>
          <path d="M36 107L80 40L124 107Z" fill={hue} />
          <path d="M36 107L80 40L124 107Z" fill={shine} />
          <path d="M68 107L80 70L92 107Z" fill={GOLD} />
          <path d="M80 40V26" stroke="#8a5a33" strokeWidth="3" strokeLinecap="round" />
          <path d="M80 26L96 31L80 36Z" fill="#f39bb0" />
          <path d="M112 60V70" stroke={GOLD} strokeWidth="2" />
          <rect x="107" y="70" width="10" height="13" rx="3" fill={GOLD} />
          <circle cx="112" cy="77" r="10" fill={glow} />
        </>
      );
  }
}

export function Landmark({
  kind,
  hue,
  lit = false,
  className,
}: {
  kind: LandmarkKind;
  hue: string;
  /** Finished islands glow */
  lit?: boolean;
  className?: string;
}) {
  const raw = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ids: Ids = { shine: `${raw}s`, glow: `${raw}g`, shade: `${raw}d` };
  return (
    <svg viewBox="0 0 160 160" className={className} aria-hidden focusable="false">
      <defs>
        <radialGradient id={ids.shine} cx="0.32" cy="0.25" r="0.75">
          <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#000" stopOpacity="0.18" />
        </radialGradient>
        <radialGradient id={ids.glow}>
          <stop offset="0" stopColor="#fff7d0" stopOpacity="1" />
          <stop offset="0.5" stopColor={GOLD} stopOpacity="0.55" />
          <stop offset="1" stopColor={GOLD} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={ids.shade} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a5a8c" />
          <stop offset="1" stopColor="#3b2a5c" />
        </linearGradient>
      </defs>
      {lit && <circle cx="80" cy="80" r="76" fill={`url(#${ids.glow})`} opacity="0.55" />}
      <ellipse cx="80" cy="154" rx="38" ry="4" fill="#000" opacity="0.2" />
      <path d="M18 108Q26 140 80 150Q134 140 142 108Z" fill={`url(#${ids.shade})`} />
      <ellipse cx="80" cy="108" rx="62" ry="17" fill={hue} />
      <ellipse cx="80" cy="108" rx="62" ry="17" fill={`url(#${ids.shine})`} />
      {drawings(kind, hue, ids)}
    </svg>
  );
}
