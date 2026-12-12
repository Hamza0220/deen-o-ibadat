"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { readTranslation } from "@/lib/theme";

export type FamilyWord = { text: string; en: string; ur: string };

type QuestionItem = {
  en: string;
  ur: string;
  kidEn: string;
  kidUr: string;
};

function buildQuestions({
  night,
  surahList,
  openingKey,
  sajdahKeys,
  words,
}: {
  night: number;
  surahList: string;
  openingKey: string;
  sajdahKeys: string[];
  words: FamilyWord[];
}): QuestionItem[] {
  const q1: QuestionItem =
    words.length > 0
      ? {
          en: `Tonight's recitation in ${surahList} (Juz ${night}) repeats words such as ${words.map((w) => `${w.text} (${w.en})`).join(", ")}. Which word did you recognise while listening?`,
          ur: `آج رات ${surahList} (پارہ ${night}) کی تلاوت میں ${words.map((w) => `${w.text} (${w.ur || w.en})`).join("، ")} جیسے الفاظ بار بار آتے ہیں۔ سنتے ہوئے آپ نے کون سا لفظ پہچانا؟`,
          kidEn: `Can you spot the Arabic word ${words[0].text} ("${words[0].en}") when we listen to Juz ${night} together?`,
          kidUr: `آج کا عربی لفظ ${words[0].text} (${words[0].ur || words[0].en}) یاد رکھیں — کیا ہم مل کر تلاوت سنتے ہوئے اسے پہچان سکتے ہیں؟`,
        }
      : {
          en: `Tonight's recitation covers ${surahList} (Juz ${night}). Which surah name or repeated word stood out to you while listening?`,
          ur: `آج رات ${surahList} (پارہ ${night}) کی تلاوت ہوگی۔ سنتے ہوئے آپ کو کون سی سورت یا لفظ سب سے زیادہ یاد رہا؟`,
          kidEn: `As we listen to ${surahList} tonight, let's see who remembers one Arabic word from the recitation!`,
          kidUr: `آج ${surahList} کی تلاوت سن کر بتائیں: آپ کو کون سا ایک عربی لفظ یاد رہا؟`,
        };

  const q2: QuestionItem = {
    en: `Read the translation of tonight's opening ayah (${openingKey}) aloud together after Taraweeh or at Iftar. Which line stayed in each person's heart, and why?`,
    ur: `تراویح کے بعد یا افطار پر آج کی پہلی آیت (${openingKey}) کا ترجمہ مل کر پڑھیں۔ گھر کے ہر فرد کے دل کو کون سی بات سب سے زیادہ لگی؟`,
    kidEn: `After listening to ayah ${openingKey} together, what is one blessing we want to thank Allah for tonight?`,
    kidUr: `آیت ${openingKey} کا ترجمہ سننے کے بعد بتائیں: آج رات ہم اللہ تعالیٰ کا کس نعمت پر شکر ادا کریں؟`,
  };

  const rotatingFallback: QuestionItem[] = [
    {
      en: "What is one small act of patience, gratitude, or helping at home each of us wants to practise before Iftar tomorrow?",
      ur: "کل افطار سے پہلے ہم سب گھر میں صبر، شکر یا کسی کی مدد کا کون سا ایک چھوٹا سا کام کریں؟",
      kidEn: "What is one kind thing we can do to help at home before tomorrow's Iftar?",
      kidUr: "کل افطار سے پہلے گھر میں ہم کون سا ایک اچھا اور مدد کا کام کریں؟",
    },
    {
      en: `Did tonight's recitation in Juz ${night} spark a question? Write it down together to check in the tafsir above or send to Ask a Teacher.`,
      ur: `کیا پارہ ${night} کی تلاوت سنتے ہوئے ذہن میں کوئی سوال آیا؟ اسے لکھ کر اوپر تفسیر میں دیکھیں یا استاد سے پوچھیں۔`,
      kidEn: "Is there anything from tonight's recitation you felt curious about and want to ask together?",
      kidUr: "آج کی تلاوت سن کر کوئی ایسی بات جو آپ جاننا چاہتے ہوں؟ آئیے مل کر اس پر بات کریں۔",
    },
    {
      en: `Before sleeping, let each person choose one ayah from Juz ${night} to listen to again slowly with its translation.`,
      ur: `سونے سے پہلے گھر کا ہر فرد پارہ ${night} کی ایک آیت چنے جسے سب مل کر ترجمے کے ساتھ دوبارہ سنیں۔`,
      kidEn: `Which ayah from tonight's reading (${surahList}) would you like us to listen to one more time before bed?`,
      kidUr: `سونے سے پہلے آج کی کون سی آیت ہم سب ایک بار پھر مل کر سنیں؟`,
    },
  ];

  const q3: QuestionItem =
    sajdahKeys.length > 0
      ? {
          en: `Tonight's portion includes a sajdah (prostration) ayah at ${sajdahKeys.join(", ")}. Ask everyone at home: what dua did you make when going into prostration?`,
          ur: `آج کے حصے میں آیتِ سجدہ (${sajdahKeys.join("، ")}) شامل ہے۔ گھر میں سب سے پوچھیں: سجدے میں جاتے وقت آپ نے کیا دعا مانگی؟`,
          kidEn: `Tonight the imam makes a special sajdah during the recitation (${sajdahKeys[0]}). What good wish or dua would you like to ask Allah for in sajdah?`,
          kidUr: `آج تلاوت کے دوران آیتِ سجدہ (${sajdahKeys[0]}) پر سب ایک ساتھ سجدہ کرتے ہیں۔ آپ سجدے میں اللہ تعالیٰ سے کیا اچھی دعا مانگنا چاہیں گے؟`,
        }
      : rotatingFallback[night % rotatingFallback.length];

  return [q1, q2, q3];
}

/**
 * Three open-ended conversation prompts for families at Iftar, Sehri, or after Taraweeh,
 * anchored strictly to tonight's Quran Foundation metadata (never AI-generated tafsir or rulings).
 */
export function FamilyCards({
  night,
  surahList,
  openingKey,
  sajdahKeys,
  words,
}: {
  night: number;
  surahList: string;
  openingKey: string;
  sajdahKeys: string[];
  words: FamilyWord[];
}) {
  const [kidMode, setKidMode] = useState(false);
  const [copied, setCopied] = useState(false);

  const questions = buildQuestions({ night, surahList, openingKey, sajdahKeys, words });

  async function copyQuestions() {
    const lang = readTranslation();
    const header =
      lang === "ur"
        ? `گھر والوں کے لیے گفتگو · رات ${night} (پارہ ${night})`
        : `Family table questions · Night ${night} (Juz ${night})`;
    const lines = questions.map((q, idx) => {
      const text = lang === "ur" ? (kidMode ? q.kidUr : q.ur) : kidMode ? q.kidEn : q.en;
      return `${idx + 1}. ${text}`;
    });
    const url = `${window.location.origin}/tonight/${night}`;
    try {
      await navigator.clipboard.writeText([header, ...lines, url].join("\n\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked or unavailable.
    }
  }

  return (
    <section aria-labelledby="family-cards-title" className="neu-raised p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            <UsersThreeIcon size={16} aria-hidden />
            After Taraweeh or at Iftar
          </p>
          <h2 id="family-cards-title" className="mt-1 text-xl font-semibold">
            <span data-tr-lang="en">Family table questions</span>
            <span data-tr-lang="ur" lang="ur" className="urdu-text text-2xl">
              گھر والوں کے لیے گفتگو
            </span>
          </h2>
          <p className="mt-1 text-sm text-muted">
            Three gentle prompts to talk over tonight&apos;s recitation together at home.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="Audience" className="neu-inset flex gap-1 p-1">
            <button
              type="button"
              role="radio"
              aria-checked={!kidMode}
              onClick={() => setKidMode(false)}
              className={cn(
                "min-h-10 cursor-pointer rounded-[0.6rem] px-3 text-xs font-semibold",
                !kidMode ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
              )}
            >
              Everyone
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={kidMode}
              onClick={() => setKidMode(true)}
              className={cn(
                "min-h-10 cursor-pointer rounded-[0.6rem] px-3 text-xs font-semibold",
                kidMode ? "neu-raised-sm text-accent" : "text-muted hover:text-text",
              )}
            >
              With children
            </button>
          </div>

          <button
            type="button"
            onClick={() => void copyQuestions()}
            className="neu-raised-sm neu-press inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold"
          >
            {copied ? (
              <>
                <CheckIcon size={15} weight="bold" className="text-accent" aria-hidden />
                <span className="text-accent">Copied</span>
              </>
            ) : (
              <>
                <CopyIcon size={15} aria-hidden />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      <ol className="mt-5 grid gap-3">
        {questions.map((q, idx) => (
          <li key={idx} className="neu-inset flex items-start gap-3 p-4">
            <span className="neu-raised-sm grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-semibold text-accent">
              {idx + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p data-tr-lang="en" className="text-sm leading-6 text-pretty">
                {kidMode ? q.kidEn : q.en}
              </p>
              <p data-tr-lang="ur" lang="ur" dir="rtl" className="urdu-text text-lg leading-8">
                {kidMode ? q.kidUr : q.ur}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-4 text-xs text-muted">
        Conversation prompts for families (interface guide — read the unaltered ayat and tafsir above).
      </p>
    </section>
  );
}
