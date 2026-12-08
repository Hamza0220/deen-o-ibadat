import "server-only";
import { getHadith, type GradedHadith } from "@/lib/hadith";
import { placeAnswer, rotatePick, seed } from "./pick";
import {
  DHIKR,
  DHIKR_ORDER,
  SALAH_STEPS,
  TEACHING,
  refLabel,
  stepOf,
  type DhikrId,
  type HadithRef,
  type MeaningRule,
} from "./salah";

/**
 * Builds the prayer stages from the Hadith API. Every text shown is a piece of a hadith, cut out by position
 * (the editors' «…» quotes and the sentence stops of the Urdu edition) and never retyped or reworded. If a
 * piece cannot be found exactly, it is left out; the full hadith is always one tap away.
 */

export type SourceNote = { label: string; url: string; grades: { name: string; grade: string }[] };

export type DhikrText = {
  id: DhikrId;
  /** The words said, fully voweled where the Arabic edition matches, one line per quote */
  lines: string[];
  /** The meaning in Urdu, when the source gives it */
  meaning: string | null;
  source: SourceNote;
  meaningSource: SourceNote | null;
  /** The whole hadith the words come from (Arabic, Urdu, English) */
  full: GradedHadith;
};

export type Teaching = { arabic: string | null; urduLines: string[]; source: SourceNote; full: GradedHadith };

export type NextStepQuiz = { kind: "next-step"; after: string; answer: string; options: string[] };
export type WhereQuiz = { kind: "where"; dhikr: DhikrId; answer: string; options: string[] };

export type SalahStepsContent = {
  kind: "salah-steps";
  teaching: Teaching | null;
  dhikr: Partial<Record<DhikrId, DhikrText>>;
  quiz: NextStepQuiz;
};

export type SalahWordsContent = { kind: "salah-words"; dhikr: DhikrText[]; quiz: WhereQuiz | null };

/* ------------------------------- Reading the text ------------------------------- */

const MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
const PUNCTUATION = /[​-‏،؛؟۔.,:;!?"'«»“”(){}[\]\-–—]/g;
/** Quote marks, stops and direction marks at the start or end of a cut piece */
const EDGES = /^[\s‎‏"'«»“”.،,]+|[\s‎‏"'«»“”.،,]+$/g;

/** A word without vowel marks or punctuation, with letter shapes made the same (for matching only). */
function bare(word: string): string {
  return word
    .normalize("NFC")
    .replace(MARKS, "")
    .replace(PUNCTUATION, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[ىی]/g, "ي")
    .replace(/ک/g, "ك")
    .replace(/[ةۃہ]/g, "ه");
}

const clean = (text: string) => text.replace(/[‎‏]/g, "").replace(/\s+/g, " ").replace(EDGES, "").trim();

/** The «…» quotes of a text, with where each one ends */
function quotes(text: string): { text: string; end: number }[] {
  return [...text.matchAll(/«([^»]*)»/g)].map((m) => ({ text: m[1], end: (m.index ?? 0) + m[0].length }));
}

/** The same words as `plain`, as written (voweled) in the Arabic edition; null if they are not there exactly. */
function voweled(arabic: string, plain: string): string | null {
  const target = plain.split(/\s+/).map(bare).filter(Boolean);
  const words = arabic
    .split(/\s+/)
    .map((word) => ({ word, bare: bare(word) }))
    .filter((w) => w.bare);
  for (let i = 0; i + target.length <= words.length; i++) {
    if (target.every((t, k) => words[i + k].bare === t)) {
      return clean(words.slice(i, i + target.length).map((w) => w.word).join(" "));
    }
  }
  return null;
}

/** Sentences of an Urdu text, each with its stop */
function sentences(text: string): string[] {
  return text
    .split("۔")
    .map((s) => clean(s))
    .filter(Boolean)
    .map((s) => `${s}۔`);
}

function meaningOf(urdu: string, rule: MeaningRule): string | null {
  const quote = quotes(urdu)[rule.after];
  if (!quote) return null;
  const rest = urdu.slice(quote.end);
  let out: string | null = null;
  if (rule.until === "quote") out = rest.match(/”([^“]+)“/)?.[1] ?? null;
  else if (rule.until === "next-segment") out = rest.split("«")[0];
  else if (rule.until === "end") out = rest;
  else out = sentences(rest).slice(0, rule.count ?? 1).join(" ");
  if (!out) return null;
  if (rule.trimEndWords) out = clean(out).split(" ").slice(0, -rule.trimEndWords).join(" ");
  if (rule.plusLastSentences) out = `${clean(out)} ${sentences(urdu).slice(-rule.plusLastSentences).join(" ")}`;
  return clean(out) || null;
}

/* ---------------------------------- Sources ---------------------------------- */

function note(ref: HadithRef, hadith: GradedHadith): SourceNote {
  return { label: refLabel(ref), url: hadith.url, grades: hadith.grades };
}

const hadithCache = new Map<string, Promise<GradedHadith>>();

/** One hadith, fetched once per build even when several words come from it. */
function hadith(ref: HadithRef): Promise<GradedHadith> {
  const id = `${ref.collection}:${ref.number}`;
  let pending = hadithCache.get(id);
  if (!pending) {
    pending = getHadith(ref.collection, ref.number);
    hadithCache.set(id, pending);
    pending.catch(() => hadithCache.delete(id));
  }
  return pending;
}

async function dhikrText(id: DhikrId): Promise<DhikrText | null> {
  const spec = DHIKR[id];
  const full = await hadith(spec.arabic.ref);
  const found = quotes(full.urdu);
  const lines = spec.arabic.segments.flatMap((n) => {
    const quote = found[n];
    if (!quote) return [];
    return [voweled(full.arabic, quote.text) ?? clean(quote.text)];
  });
  if (lines.length !== spec.arabic.segments.length) return null;

  let meaning: string | null = null;
  let meaningSource: SourceNote | null = null;
  if (spec.meaning) {
    const from = await hadith(spec.meaning.ref).catch(() => null);
    meaning = from ? meaningOf(from.urdu, spec.meaning) : null;
    meaningSource = from && meaning ? note(spec.meaning.ref, from) : null;
  }
  return { id, lines, meaning, source: note(spec.arabic.ref, full), meaningSource, full };
}

async function allDhikr(): Promise<DhikrText[]> {
  const settled = await Promise.allSettled(DHIKR_ORDER.map(dhikrText));
  return settled.flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : []));
}

/** Bukhari 757: the Arabic of the Prophet's teaching (its last quote) and the Urdu of it (its last six sentences). */
async function teaching(): Promise<Teaching | null> {
  const full = await hadith(TEACHING).catch(() => null);
  if (!full) return null;
  const arabicQuotes = full.arabic.split('"').map(clean).filter((_, i) => i % 2 === 1);
  return {
    arabic: arabicQuotes.at(-1) || null,
    urduLines: sentences(full.urdu).slice(-6),
    source: note(TEACHING, full),
    full,
  };
}

/* ---------------------------------- Quizzes ---------------------------------- */

/** "What comes after …?": the order of the steps is the order of the hadith. */
function nextStepQuiz(): NextStepQuiz {
  const firsts = SALAH_STEPS.slice(0, -1);
  const at = seed("salah-next") % firsts.length;
  const after = SALAH_STEPS[at];
  const answer = SALAH_STEPS[at + 1];
  const others = rotatePick(
    SALAH_STEPS.filter((s) => s.id !== answer.id && s.id !== after.id && s.posture !== answer.posture),
    2,
    seed("salah-next-o"),
  );
  return { kind: "next-step", after: after.id, answer: answer.id, options: placeAnswer(answer.id, others.map((s) => s.id), seed("salah-next-p")) };
}

/** "In which step do we say this?" */
function whereQuiz(dhikr: DhikrText[]): WhereQuiz | null {
  const askable = dhikr.filter((d) => d.id !== "durood" && d.id !== "dua" && stepOf(d.id));
  if (askable.length === 0) return null;
  const pick = askable[seed("salah-where") % askable.length];
  const answer = stepOf(pick.id)!;
  const others = rotatePick(
    SALAH_STEPS.filter((s) => s.posture !== answer.posture && s.say.length > 0),
    2,
    seed("salah-where-o"),
  );
  return { kind: "where", dhikr: pick.id, answer: answer.id, options: placeAnswer(answer.id, others.map((s) => s.id), seed("salah-where-p")) };
}

/* --------------------------------- The stages --------------------------------- */

export async function getSalahStepsContent(): Promise<SalahStepsContent> {
  const [taught, dhikr] = await Promise.all([teaching(), allDhikr()]);
  return {
    kind: "salah-steps",
    teaching: taught,
    dhikr: Object.fromEntries(dhikr.map((d) => [d.id, d])),
    quiz: nextStepQuiz(),
  };
}

export async function getSalahWordsContent(): Promise<SalahWordsContent> {
  const dhikr = await allDhikr();
  return { kind: "salah-words", dhikr, quiz: whereQuiz(dhikr) };
}
