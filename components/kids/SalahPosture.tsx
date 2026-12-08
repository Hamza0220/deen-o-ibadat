import type { Posture } from "@/lib/kids/salah";

/**
 * The positions of the prayer as plain pictograms: rounded lines and a round head with no face, seen from the
 * side, on a prayer mat (Hamza's choice, 8 Dec: faceless silhouettes, like the drawings in Pakistani prayer
 * books). They show only the position, not finer details such as where the hands rest, which differ between
 * schools and are left to parents and teachers.
 */

type Shape = { lines: [number, number][][]; head: [number, number]; extra?: "turn" };

const SITTING: [number, number][][] = [
  [[32, 105], [72, 105]],
  [[41, 95], [74, 100]],
  [[40, 95], [44, 58]],
  [[44, 62], [66, 93]],
];

const SHAPES: Record<Posture, Shape> = {
  takbir: {
    head: [58, 17],
    lines: [
      [[58, 31], [58, 66], [58, 105], [66, 105]],
      [[58, 35], [70, 39], [66, 21]],
    ],
  },
  qiyam: {
    head: [58, 17],
    lines: [
      [[58, 31], [58, 66], [58, 105], [66, 105]],
      [[58, 35], [57, 53], [70, 49]],
    ],
  },
  qawmah: {
    head: [58, 17],
    lines: [
      [[58, 31], [58, 66], [58, 105], [66, 105]],
      [[58, 35], [60, 63]],
    ],
  },
  ruku: {
    head: [93, 68],
    lines: [
      [[82, 66], [44, 66], [44, 105], [52, 105]],
      [[80, 69], [47, 86]],
    ],
  },
  sajdah: {
    head: [90, 98],
    lines: [
      [[30, 105], [54, 105], [46, 78], [79, 96]],
      [[77, 97], [83, 106]],
    ],
  },
  jalsah: { head: [45, 45], lines: SITTING },
  tashahhud: { head: [45, 45], lines: SITTING },
  salam: { head: [45, 45], lines: SITTING, extra: "turn" },
};

const path = (points: [number, number][]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");

export function SalahPosture({ posture, className = "" }: { posture: Posture; className?: string }) {
  const shape = SHAPES[posture];
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <rect x="14" y="104" width="92" height="10" rx="5" fill="#f5c451" opacity="0.55" />
      <rect x="20" y="107" width="80" height="4" rx="2" fill="#c98b2a" opacity="0.35" />
      <g fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
        {shape.lines.map((points, i) => (
          <path key={i} d={path(points)} />
        ))}
      </g>
      <circle cx={shape.head[0]} cy={shape.head[1]} r="9.5" fill="currentColor" />
      {shape.extra === "turn" && (
        <g fill="none" stroke="#c98b2a" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M28 36 Q45 20 62 36" />
          <path d="M57 30 L62 36 L55 38" />
          <path d="M33 30 L28 36 L35 38" />
        </g>
      )}
    </svg>
  );
}
