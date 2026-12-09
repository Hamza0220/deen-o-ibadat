import { AsaanPrayer } from "@/components/asaan/AsaanLive";
import { AsaanTitle } from "@/components/asaan/ui";

export const metadata = { title: "Prayer times" };

export default function AsaanPrayerPage() {
  return (
    <>
      <AsaanTitle en="Prayer times" ur="نماز کے اوقات" />
      <AsaanPrayer />
    </>
  );
}
