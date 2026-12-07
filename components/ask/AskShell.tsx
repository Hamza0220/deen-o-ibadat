import type { ReactNode } from "react";
import { PageTransition } from "@/components/app/PageTransition";
import { Notice } from "@/components/ui/Notice";
import { LIVE_BACKEND } from "@/lib/supabase/browser";

export const LEARNING_NOTICE = "For learning only, not a fatwa. For rulings, please ask a qualified mufti.";

/**
 * Ask a Teacher page wrapper. Navigation and the page frame come from the
 * shared app shell; this keeps the always-visible "not a fatwa" notice.
 */
export function AskShell({ children }: { children: ReactNode }) {
  return (
    <PageTransition>
      <Notice tone="info" className="mb-8">
        {LEARNING_NOTICE}
      </Notice>
      <div className="min-w-0">{children}</div>
      <p className="mt-10 text-center text-xs text-muted">
        Questions are answered by volunteer teachers, never AI.{LIVE_BACKEND ? "" : " · Sample data while the live version is being connected."}
      </p>
    </PageTransition>
  );
}
