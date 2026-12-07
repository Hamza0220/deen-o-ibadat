/** Noor meter: a brass-rimmed crescent that fills with gold as stages are finished. */
export function NoorMeter({ lit, total }: { lit: number; total: number }) {
  const fill = total ? lit / total : 0;
  return (
    <div className="flex items-center gap-1.5" role="img" aria-label={`Noor collected: ${lit} of ${total} stages`}>
      <svg viewBox="0 0 48 48" className="size-11 drop-shadow-[0_0_10px_rgba(245,196,81,0.45)]" aria-hidden>
        <defs>
          <mask id="noor-meter-crescent">
            <circle cx="24" cy="24" r="17" fill="#fff" />
            <circle cx="31" cy="18" r="14" fill="#000" />
          </mask>
          <linearGradient id="noor-meter-gold" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#c98b2a" />
            <stop offset="1" stopColor="#fff0b5" />
          </linearGradient>
          <linearGradient id="noor-meter-brass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff0b5" />
            <stop offset="0.5" stopColor="#f5c451" />
            <stop offset="1" stopColor="#8a5c16" />
          </linearGradient>
        </defs>
        <circle cx="24" cy="24" r="22" fill="#141a3c" stroke="url(#noor-meter-brass)" strokeWidth="3" />
        <g mask="url(#noor-meter-crescent)">
          <rect width="48" height="48" fill="#2c2f63" />
          <rect y={48 - 48 * fill} width="48" height={48 * fill} fill="url(#noor-meter-gold)" />
        </g>
      </svg>
      <span className="text-sm font-extrabold leading-none text-[#fff8e6]">
        {lit}/{total}
        <span lang="ur" className="urdu-text block text-[11px] font-normal leading-[1.9] text-[#f5c451]">
          مرحلے
        </span>
      </span>
    </div>
  );
}
