import { PageTransition } from "@/components/app/PageTransition";
import { OfflineQuranReader } from "@/components/quran/OfflineQuranReader";

export const metadata = {
  title: "Offline Quran Reader",
  other: { google: "notranslate" },
};

export default function OfflineQuranPage() {
  return (
    <PageTransition>
      <OfflineQuranReader />
    </PageTransition>
  );
}
