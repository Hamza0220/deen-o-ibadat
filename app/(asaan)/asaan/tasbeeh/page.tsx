import { AsaanTasbeeh } from "@/components/asaan/AsaanTasbeeh";
import { AsaanTitle } from "@/components/asaan/ui";

export const metadata = { title: "Tasbeeh" };

export default function AsaanTasbeehPage() {
  return (
    <>
      <AsaanTitle en="Tasbeeh" ur="تسبیح" />
      <AsaanTasbeeh />
    </>
  );
}
