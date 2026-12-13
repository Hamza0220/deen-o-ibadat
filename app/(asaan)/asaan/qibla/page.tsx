import { AsaanQibla } from "@/components/asaan/AsaanQibla";
import { AsaanTitle } from "@/components/asaan/ui";

export const metadata = { title: "Qibla direction" };

export default function AsaanQiblaPage() {
  return (
    <>
      <AsaanTitle en="Qibla direction" ur="قبلہ کا رخ" />
      <AsaanQibla />
    </>
  );
}
