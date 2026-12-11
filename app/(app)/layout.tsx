import { AppShell } from "@/components/app/AppShell";
import { SupportChat } from "@/components/support/SupportChat";

/**
 * Every page in this group (dashboard, tonight, quran, iftar, ask, settings) gets the app frame, and the
 * "Help and feedback" chat (grown-ups only; Noor World and Asaan mode have their own layouts without it).
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <AppShell>{children}</AppShell>
      <SupportChat />
    </>
  );
}
