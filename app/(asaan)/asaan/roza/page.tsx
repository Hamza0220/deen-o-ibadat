import { AsaanFast } from "@/components/asaan/AsaanLive";
import { AsaanTitle } from "@/components/asaan/ui";

export const metadata = { title: "Sehri and iftar" };

export default function AsaanFastPage() {
  return (
    <>
      <AsaanTitle en="Sehri and iftar" ur="سحری اور افطار" />
      <AsaanFast />
    </>
  );
}
