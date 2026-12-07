import { Suspense } from "react";
import { NightLoading, NoorWorld } from "@/components/kids/NoorWorld";
import { getKidsAyah, TRANSLATION_NAMES, URDU_VOICE } from "@/lib/kids/content";
import { RECITER } from "@/lib/quran/tonight";

export const metadata = { title: { absolute: "Noor World · نور کی دنیا" }, other: { google: "notranslate" } };

/** Noor World: the Gate of Noor, opened with Bismillah (Quran 1:1), then the map of stages. */
export default function NoorWorldPage() {
  return (
    <Suspense fallback={<NightLoading />}>
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  // If the ayah cannot be loaded, the gate still opens; it just shows no ayah (never a made-up one).
  const ayah = await getKidsAyah("1:1").catch(() => null);
  const credits = { reciter: RECITER.name, ur: TRANSLATION_NAMES.ur, en: TRANSLATION_NAMES.en, urduVoice: URDU_VOICE.name };
  return <NoorWorld gate={ayah} credits={credits} />;
}
