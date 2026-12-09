import Link from "next/link";
import {
  BookOpenTextIcon,
  CalendarCheckIcon,
  ChalkboardTeacherIcon,
  ChatsCircleIcon,
  CompassIcon,
  HandCoinsIcon,
  HandsPrayingIcon,
  HandTapIcon,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";

/** The phone home screen's shortcuts: the tools people open most, one tap each, like an app's icon grid. */
const ACTIONS: { href: string; label: string; ur: string; Icon: Icon }[] = [
  { href: "/quran", label: "Quran", ur: "قرآن", Icon: BookOpenTextIcon },
  { href: "/qaida", label: "Qaida", ur: "نورانی قاعدہ", Icon: ChalkboardTeacherIcon },
  { href: "/duas", label: "Duas", ur: "دعائیں", Icon: HandsPrayingIcon },
  { href: "/tasbeeh", label: "Tasbeeh", ur: "تسبیح", Icon: HandTapIcon },
  { href: "/qibla", label: "Qibla", ur: "قبلہ", Icon: CompassIcon },
  { href: "/tracker", label: "Khatam", ur: "ختم", Icon: CalendarCheckIcon },
  { href: "/zakat", label: "Zakat", ur: "زکوٰۃ", Icon: HandCoinsIcon },
  { href: "/ask", label: "Ask", ur: "پوچھیں", Icon: ChatsCircleIcon },
];

export function QuickActions({ className }: { className?: string }) {
  return (
    <nav aria-label="Shortcuts" className={cn("grid grid-cols-4 gap-x-2 gap-y-4", className)}>
      {ACTIONS.map(({ href, label, ur, Icon }) => (
        <Link key={href} href={href} className="group flex flex-col items-center gap-1 text-center">
          <span className="neu-raised-sm grid size-14 place-items-center rounded-[1.15rem] text-accent transition-transform duration-150 group-active:scale-90">
            <Icon size={26} weight="duotone" aria-hidden />
          </span>
          <span className="text-[0.72rem] font-semibold leading-tight">{label}</span>
          <span lang="ur" className="urdu-text text-[0.8rem] leading-[1.5] text-muted">
            {ur}
          </span>
        </Link>
      ))}
    </nav>
  );
}
