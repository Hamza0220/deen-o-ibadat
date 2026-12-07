import { PaletteIcon } from "@phosphor-icons/react/ssr";

/**
 * Colour key for the QCF V4 Tajweed mushaf. Rule names and colours are the
 * key Quran.com uses for this font, published in the Quran Foundation docs:
 * https://api-docs.quran.foundation/docs/tutorials/fonts/font-rendering
 * ("Tajweed Color Themes" → "Color Key"). One colour per app theme.
 */
const RULES: { name: string; light: string; dark: string; sepia: string }[] = [
  { name: "Silent letter", light: "#A5A5A5", dark: "#999999", sepia: "#ABABAB" },
  { name: "Normal madd (2)", light: "#CE9E00", dark: "#FFC1E0", sepia: "#C09725" },
  { name: "Separated madd (2/4/6)", light: "#FF7B00", dark: "#FF8E3B", sepia: "#E67B00" },
  { name: "Connected madd (4/5)", light: "#F40000", dark: "#FF5E8E", sepia: "#FF0000" },
  { name: "Necessary madd (6)", light: "#B50000", dark: "#E30000", sepia: "#B7001C" },
  { name: "Ghunna / ikhfa'", light: "#09B000", dark: "#26B55D", sepia: "#09B000" },
  { name: "Qalqala (echo)", light: "#2FADFF", dark: "#00DEFF", sepia: "#00B4E0" },
  { name: "Tafkhim (heavy)", light: "#3F48E6", dark: "#3C84D5", sepia: "#134FE1" },
];

export function TajweedLegend() {
  return (
    <details className="neu-raised mt-5 p-5" open>
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
        <PaletteIcon size={20} weight="light" className="text-accent" aria-hidden />
        Tajweed colour key
      </summary>
      <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2.5 text-sm min-[420px]:grid-cols-2">
        {RULES.map((rule) => (
          <li key={rule.name} className="flex items-center gap-3">
            <span
              aria-hidden
              className="tj-swatch h-4 w-4 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)]"
              style={{ ["--tj-light" as string]: rule.light, ["--tj-dark" as string]: rule.dark, ["--tj-sepia" as string]: rule.sepia }}
            />
            {rule.name}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs leading-5 text-muted">
        Colours are built into the King Fahd Complex Tajweed font (QCF V4). Key as published by Quran Foundation. The
        colours help you notice a rule; learn the rules themselves from a teacher.
      </p>
    </details>
  );
}
