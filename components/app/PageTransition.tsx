import { ViewTransition, type ReactNode } from "react";

/**
 * Wraps a page so tab changes slide like a native app.
 * Must be used in each page.tsx (not a layout): layouts persist across
 * navigations, so enter/exit would never fire there (Next.js view-transitions guide).
 * Animations live in app/globals.css and switch off under reduced motion.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition
      enter={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "page-fade" }}
      exit={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "page-fade" }}
      default="none"
    >
      <div>{children}</div>
    </ViewTransition>
  );
}
