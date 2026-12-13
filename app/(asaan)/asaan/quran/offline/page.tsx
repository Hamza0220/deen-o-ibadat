import { AsaanOfflineQuran } from "@/components/asaan/AsaanOfflineQuran";
import { AsaanTitle } from "@/components/asaan/ui";

export const metadata = { title: "Read the Quran (Offline)" };

export default function AsaanOfflineQuranPage() {
  return (
    <>
      <AsaanTitle en="Read the Quran" ur="قرآن پڑھیں" />
      <AsaanOfflineQuran />
    </>
  );
}
