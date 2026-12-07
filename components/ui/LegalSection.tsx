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

/** How to reach the team. Shows a clear note while the email is still a placeholder. */
export function ContactBlock() {
  return (
    <ul>
      <li>
        Email:{" "}
        {SITE.emailIsPlaceholder ? (
          <span className="font-semibold">to be added before launch</span>
        ) : (
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
        )}
      </li>
      <li>
        Post: {SITE.team}, {SITE.city}
      </li>
    </ul>
  );
}
