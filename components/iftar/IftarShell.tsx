import type { ReactNode } from "react";
import { PageTransition } from "@/components/app/PageTransition";

/**
 * Iftar Table page wrapper. Navigation and the page frame now come from the
 * shared app shell (app/(app)/layout.tsx), so this only adds the page
 * transition and an honest note while the data is still sample data.
 */
export function IftarShell({ children }: { children: ReactNode }) {
  return (
    <PageTransition>
      <div className="min-w-0">{children}</div>
      <p className="mt-10 text-center text-xs text-muted">
        Share a meal. Keep personal details private. · Sample data while the live version is being connected.
      </p>
    </PageTransition>
  );
}
