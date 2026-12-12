import type { ReactNode } from "react";
import { SITE } from "@/lib/site";

/** One titled block of long-form text (Privacy, Terms, About). */
export function LegalSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="neu-raised p-6 sm:p-8">
      <h2 id={id} className="font-display-tight text-xl font-semibold">
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-[0.95rem] leading-7 text-pretty [&_a]:font-semibold [&_a]:text-accent [&_a]:underline-offset-4 hover:[&_a]:underline [&_li]:ms-5 [&_ul]:list-disc [&_ul]:space-y-1.5">
        {children}
      </div>
    </section>
  );
}

/** How to reach the team. Uses the configured email when set, or points clearly to the human-answered support channels. */
export function ContactBlock() {
  return (
    <ul>
      {SITE.emailIsPlaceholder ? (
        <li>
          Help &amp; feedback: use the <strong>Help and feedback</strong> live chat button on any grown-up page
          (answered directly by {SITE.team}), or press <strong>Report</strong> beside any ayah, question, answer or
          event.
        </li>
      ) : (
        <li>
          Email: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
        </li>
      )}
      <li>
        Team: {SITE.team}, {SITE.city}
      </li>
    </ul>
  );
}
