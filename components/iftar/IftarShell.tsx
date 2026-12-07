import type { ReactNode } from "react";
import { PageTransition } from "@/components/app/PageTransition";
import { LIVE_BACKEND } from "@/lib/supabase/browser";

/**
 * Iftar Table page wrapper. Navigation and the page frame now come from the
 * shared app shell (app/(app)/layout.tsx), so this only adds the page
 * transition and, in demo mode, an honest note that the data is sample data.
 */
export function IftarShell({ children }: { children: ReactNode }) {
  return (
    <PageTransition>
      <div className="min-w-0">{children}</div>
      <p className="mt-10 text-center text-xs text-muted">
        Share a meal. Keep personal details private.{LIVE_BACKEND ? "" : " · Sample data while the live version is being connected."}
      </p>
    </PageTransition>
  );
}
