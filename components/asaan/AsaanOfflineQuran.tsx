"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ArrowLeftIcon, CloudArrowDownIcon } from "@phosphor-icons/react";
import { ASAAN_SURAHS } from "@/lib/asaan";
import {
  downloadOfflineQuranPack,
  ensureOfflineMushafFonts,
  getOfflineSurahVerses,
  loadOfflineQuranBundle,
  type OfflineQuranBundle,
} from "@/lib/quran/offline-client";
import { AsaanCard, AsaanLoading, FOCUS } from "./ui";

function subscribeOnline(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

function parseInitialSurah(): number | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const direct = Number(params.get("surah") ?? "0");
  if (direct >= 1 && direct <= 114) return direct;
  const target = params.get("target") ?? "";
  const match = /\/asaan\/quran\/(\d{1,3})/.exec(target);
  if (match) {
    const id = Number(match[1]);
    if (id >= 1 && id <= 114) return id;
  }
  return null;
}

/**
 * Large-print, high-contrast Offline Quran Reader for Asaan mode.
 * Lets elders read any of the 114 Surahs (with the 9 frequent Surahs at top)
 * in extra-large Arabic calligraphy with Urdu and English translations.
 */
export function AsaanOfflineQuran() {
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "ready"; bundle: OfflineQuranBundle }
    | { status: "error" }
  >({ status: "loading" });
  const [selectedSurah, setSelectedSurah] = useState<number | null>(() => parseInitialSurah());
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    ensureOfflineMushafFonts();
    let active = true;
    loadOfflineQuranBundle()
      .then((bundle) => {
        if (active) setState({ status: "ready", bundle });
      })
      .catch(() => {
        if (active) setState({ status: "error" });
      });
    return () => {
      active = false;
    };
  }, []);

  async function downloadNow() {
    setDownloading(true);
    try {
      await downloadOfflineQuranPack();
      const loaded = await loadOfflineQuranBundle();
      setState({ status: "ready", bundle: loaded });
    } catch {
      setState({ status: "error" });
    } finally {
      setDownloading(false);
    }
  }

  if (state.status === "loading") {
    return <AsaanLoading label="Loading Quran" />;
  }

  if (state.status === "error") {
    return (
      <AsaanCard className="text-center">
        <p className="text-3xl font-bold">Offline Quran is not saved yet</p>
        <p lang="ur" dir="rtl" className="urdu-text mt-2 text-3xl leading-[1.9] text-[#0f5132]">
          آف لائن قرآن ابھی محفوظ نہیں ہوا۔ ایک بار انٹرنیٹ آن کر کے ڈاؤن لوڈ کریں۔
        </p>
        <button
          type="button"
          disabled={downloading}
          onClick={() => void downloadNow()}
          className={`mt-6 inline-flex min-h-20 w-full cursor-pointer items-center justify-center gap-3 rounded-3xl bg-[#0f5132] px-6 text-2xl font-bold text-white ${FOCUS}`}
        >
          <CloudArrowDownIcon size={32} weight="fill" aria-hidden />
          {downloading ? "Downloading…" : "Download Quran for offline reading"}
        </button>
      </AsaanCard>
    );
  }

  const { bundle } = state;

  if (!selectedSurah) {
    const favs = ASAAN_SURAHS.flatMap((id) => bundle.meta.chapters.filter((c) => c.id === id));
    const others = bundle.meta.chapters.filter((c) => !(ASAAN_SURAHS as readonly number[]).includes(c.id));

    return (
      <div className="grid gap-5">
        <p className="text-2xl font-semibold text-[#3d4f45]">
          Tap any surah to read in large text (works without internet).
        </p>

        <ul className="grid gap-4" aria-label="Frequently read surahs">
          {[...favs, ...others].map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => {
                  setSelectedSurah(c.id);
                  window.scrollTo({ top: 0 });
                }}
                className={`flex min-h-24 w-full cursor-pointer items-center gap-4 rounded-3xl border-2 border-[#d9cdb3] bg-white px-5 py-3 text-left hover:border-[#0f5132] ${FOCUS}`}
              >
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#f3ead6] text-2xl font-bold text-[#8a5a12]">
                  {c.id}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-3xl font-bold leading-tight">{c.nameSimple}</span>
                  <span className="block text-xl text-[#3d4f45]">
                    {c.translatedNameUr ? (
                      <span lang="ur" className="urdu-text">
                        {c.translatedNameUr}
                      </span>
                    ) : (
                      c.translatedName
                    )}{" "}
                    · {c.versesCount} ayat
                  </span>
                </span>
                <span lang="ar" dir="rtl" translate="no" className="quran-text shrink-0 text-2xl leading-normal">
                  {c.nameArabic}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const chapter = bundle.meta.chapters.find((c) => c.id === selectedSurah) ?? bundle.meta.chapters[0];
  const verses = getOfflineSurahVerses(bundle, chapter.id);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setSelectedSurah(null)}
          className={`inline-flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border-2 border-[#d9cdb3] bg-white px-5 text-xl font-bold ${FOCUS}`}
        >
          <ArrowLeftIcon size={26} weight="bold" aria-hidden />
          All surahs · تمام سورتیں
        </button>

        {online && (
          <Link
            href={`/asaan/quran/${chapter.id}`}
            className={`inline-flex min-h-16 items-center rounded-2xl border-2 border-[#0f5132] bg-[#0f5132] px-5 text-xl font-bold text-white ${FOCUS}`}
          >
            Listen with audio · تلاوت سنیں
          </Link>
        )}
      </div>

      <AsaanCard solid="#0f5132" className="text-center">
        <p className="text-4xl font-bold">{chapter.nameSimple}</p>
        <p lang="ar" dir="rtl" translate="no" className="quran-text mt-2 text-4xl">
          سُورَةُ {chapter.nameArabic}
        </p>
        <p className="mt-2 text-xl">
          {chapter.versesCount} ayat · Offline reading (audio plays when online)
        </p>
      </AsaanCard>

      {chapter.bismillahPre && (
        <AsaanCard className="text-center">
          <p
            lang="ar"
            dir="rtl"
            translate="no"
            style={{ fontFamily: "dio-offline-indopak, var(--font-quran)" }}
            className="text-4xl leading-[2.3] text-[#13261d]"
          >
            {bundle.meta.bismillah.indopak}
          </p>
        </AsaanCard>
      )}

      <ol className="grid gap-4">
        {verses.map((v) => (
          <li key={v.key}>
            <AsaanCard>
              <p className="text-xl font-bold text-[#8a5a12]">Ayah {v.ayah}</p>
              <p
                lang="ar"
                dir="rtl"
                translate="no"
                style={{ fontFamily: "dio-offline-indopak, var(--font-quran)" }}
                className="mt-3 text-4xl leading-[2.35] text-[#13261d]"
              >
                {v.indopak || v.uthmani}
              </p>
              <p lang="ur" dir="rtl" className="urdu-text mt-4 text-3xl leading-[2] text-[#0f5132]">
                {v.ur}
              </p>
              <p className="mt-3 text-2xl leading-relaxed text-[#3d4f45]">{v.en}</p>
            </AsaanCard>
          </li>
        ))}
      </ol>
    </div>
  );
}
