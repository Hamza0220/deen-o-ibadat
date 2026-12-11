import type { Metadata, Viewport } from "next";

/**
 * Noor World has its own frame: no adult sidebar or tab bar, one fixed night-to-dawn palette in every theme.
 * Nothing here collects data; progress stays on the device (lib/kids/progress.ts).
 */
export const metadata: Metadata = {
  title: { default: "Noor World · نور کی دنیا", template: "%s · Noor World" },
  description: "A gentle world for children to meet the Quran and the basics of Islam, from darkness into light.",
};

export const viewport: Viewport = {
  themeColor: "#0b1026",
};

export default function KidsLayout({ children }: LayoutProps<"/kids">) {
  // data-no-chat hides the grown-ups' help chat if it was opened before coming here (globals.css)
  return (
    <div data-no-chat className="kids-world relative flex flex-1 flex-col overflow-x-clip">
      {children}
    </div>
  );
}
