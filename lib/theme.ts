/**
 * Theme and text-size preferences.
 *
 * Stored on the device only (localStorage), never sent to a server.
 * The inline script in app/layout.tsx applies them before the first paint,
 * so there is no flash of the wrong theme (see Next.js docs:
 * node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md).
 */

export const THEMES = ["system", "light", "dark", "sepia"] as const;
export type ThemeChoice = (typeof THEMES)[number];

export const TEXT_SIZES = ["small", "normal", "large", "xlarge"] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

export const THEME_KEY = "dio:v1:theme";
export const TEXT_SIZE_KEY = "dio:v1:text-size";
export const MUSHAF_LINES_KEY = "dio:v1:mushaf-lines";
export const TRANSLATION_KEY = "dio:v1:translation";
export const MUSHAF_FIT_KEY = "dio:v1:mushaf-fit";
/** "closed" when the right-hand rail is folded to icons (wide screens only) */
export const RAIL_KEY = "dio:v1:rail";

/**
 * Runs in <head> before React loads. Kept tiny and dependency-free.
 * Default is "light" (the lead's choice). "system" follows the device setting.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var d=document.documentElement;var t=localStorage.getItem("${THEME_KEY}")||"light";if(t==="system"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}if(t==="light"||t==="dark"||t==="sepia"){d.setAttribute("data-theme",t)}var s=localStorage.getItem("${TEXT_SIZE_KEY}");if(s==="small"||s==="large"||s==="xlarge"){d.setAttribute("data-text-size",s)}if(localStorage.getItem("${MUSHAF_LINES_KEY}")==="off"){d.setAttribute("data-mushaf-lines","off")}if(localStorage.getItem("${TRANSLATION_KEY}")==="en"){d.setAttribute("data-tr","en")}if(localStorage.getItem("${MUSHAF_FIT_KEY}")==="off"){d.setAttribute("data-mushaf-fit","off")}if(localStorage.getItem("${RAIL_KEY}")==="closed"){d.setAttribute("data-rail","closed")}}catch(e){}})()`;

function isTheme(value: string | null): value is ThemeChoice {
  return value !== null && (THEMES as readonly string[]).includes(value);
}

function isTextSize(value: string | null): value is TextSize {
  return value !== null && (TEXT_SIZES as readonly string[]).includes(value);
}

/** Reads the saved choice (browser only). Falls back safely if storage is blocked. */
export function readThemeChoice(): ThemeChoice {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    return isTheme(saved) ? saved : "light";
  } catch {
    return "light";
  }
}

export function readTextSize(): TextSize {
  try {
    const saved = window.localStorage.getItem(TEXT_SIZE_KEY);
    return isTextSize(saved) ? saved : "normal";
  } catch {
    return "normal";
  }
}

/** Turns "system" into the real theme using the device setting. */
export function resolveTheme(choice: ThemeChoice): Exclude<ThemeChoice, "system"> {
  if (choice !== "system") return choice;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Applies and saves the theme. */
export function applyThemeChoice(choice: ThemeChoice): void {
  document.documentElement.setAttribute("data-theme", resolveTheme(choice));
  try {
    window.localStorage.setItem(THEME_KEY, choice);
  } catch {
    // Storage can be full or blocked; the theme still applies for this visit.
  }
}

/** Applies and saves the text size. "normal" removes the attribute. */
export function applyTextSize(size: TextSize): void {
  const root = document.documentElement;
  if (size === "normal") root.removeAttribute("data-text-size");
  else root.setAttribute("data-text-size", size);
  try {
    window.localStorage.setItem(TEXT_SIZE_KEY, size);
  } catch {
    // Same as above: apply for this visit even if it cannot be saved.
  }
}

/** Ruled lines under each mushaf line, like a printed IndoPak mushaf. On by default. */
export function readMushafLines(): boolean {
  try {
    return window.localStorage.getItem(MUSHAF_LINES_KEY) !== "off";
  } catch {
    return true;
  }
}

/** Shows or hides the ruled lines and remembers the choice on this device. */
export function applyMushafLines(on: boolean): void {
  const root = document.documentElement;
  if (on) root.removeAttribute("data-mushaf-lines");
  else root.setAttribute("data-mushaf-lines", "off");
  try {
    window.localStorage.setItem(MUSHAF_LINES_KEY, on ? "on" : "off");
  } catch {
    // Applies for this visit even if it cannot be saved.
  }
}

export type TranslationLang = "en" | "ur";

/** Which translation the reader wants under the Arabic. Urdu by default; English is the option. */
export function readTranslation(): TranslationLang {
  try {
    return window.localStorage.getItem(TRANSLATION_KEY) === "en" ? "en" : "ur";
  } catch {
    return "ur";
  }
}

/** Shows the chosen translation everywhere (CSS uses html[data-tr]) and remembers it. */
export function applyTranslation(lang: TranslationLang): void {
  const root = document.documentElement;
  if (lang === "en") root.setAttribute("data-tr", "en");
  else root.removeAttribute("data-tr");
  try {
    window.localStorage.setItem(TRANSLATION_KEY, lang);
  } catch {
    // Applies for this visit even if it cannot be saved.
  }
}

/**
 * Mushaf page size: "fit" shows the whole page on one screen (default);
 * zoomed (fit off) uses the full width and scrolls.
 */
export function readMushafFit(): boolean {
  try {
    return window.localStorage.getItem(MUSHAF_FIT_KEY) !== "off";
  } catch {
    return true;
  }
}

export function applyMushafFit(fit: boolean): void {
  const root = document.documentElement;
  if (fit) root.removeAttribute("data-mushaf-fit");
  else root.setAttribute("data-mushaf-fit", "off");
  try {
    window.localStorage.setItem(MUSHAF_FIT_KEY, fit ? "on" : "off");
  } catch {
    // Applies for this visit even if it cannot be saved.
  }
}
