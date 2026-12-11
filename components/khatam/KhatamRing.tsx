import { JUZ_COUNT, type KhatamJuz } from "@/lib/khatam";

/**
 * The 30 juz as a ring, read clockwise from the top: a filled gold piece for each juz read, a gold tint for a
 * juz someone is reading, and a soft piece for a free one. The juz this device holds have a dark line on them.
 * Decorative: the same facts are in the list of juz below it, so screen readers get the summary only.
 */
export function KhatamRing({ juz, mine, size = 240 }: { juz: KhatamJuz[]; mine: Set<number>; size?: number }) {
  const byNumber = new Map(juz.map((j) => [j.juz, j]));
  const read = juz.filter((j) => j.status === "read").length;
  const taken = juz.length - read;
  const r = 100;

  const arc = (i: number) => {
    const gap = 2.2; // degrees between pieces
    const start = (i * 360) / JUZ_COUNT + gap / 2 - 90;
    const end = ((i + 1) * 360) / JUZ_COUNT - gap / 2 - 90;
    const at = (deg: number) => [120 + r * Math.cos((deg * Math.PI) / 180), 120 + r * Math.sin((deg * Math.PI) / 180)];
    const [x1, y1] = at(start);
    const [x2, y2] = at(end);
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  };

  return (
    <figure className="relative mx-auto" style={{ width: size, maxWidth: "100%" }}>
      <svg viewBox="0 0 240 240" className="block h-auto w-full" aria-hidden>
        {Array.from({ length: JUZ_COUNT }, (_, i) => {
          const j = byNumber.get(i + 1);
          return (
            <g key={i}>
              <path
                d={arc(i)}
                fill="none"
                strokeWidth={22}
                stroke={
                  j?.status === "read"
                    ? "var(--accent)"
                    : j
                      ? "color-mix(in oklab, var(--accent) 32%, transparent)"
                      : "var(--border)"
                }
              />
              {mine.has(i + 1) && <path d={arc(i)} fill="none" strokeWidth={4} stroke="var(--text)" opacity={0.55} />}
            </g>
          );
        })}
      </svg>
      <figcaption className="absolute inset-0 grid place-content-center text-center">
        <span className="font-display-tight text-5xl font-semibold tabular-nums">{read}</span>
        <span className="text-sm font-semibold text-muted">of 30 juz read</span>
        {taken > 0 && <span className="mt-1 text-xs text-muted">{taken} being read</span>}
      </figcaption>
    </figure>
  );
}
