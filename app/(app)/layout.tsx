import { AppShell } from "@/components/app/AppShell";

/** Every page in this group (dashboard, tonight, quran, iftar, ask, settings) gets the app frame. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
