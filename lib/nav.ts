import {
  BookOpenTextIcon,
  CalendarCheckIcon,
  CalendarDotsIcon,
  ChatsCircleIcon,
  ClockIcon,
  CompassIcon,
  ForkKnifeIcon,
  GearSixIcon,
  HandCoinsIcon,
  HandsPrayingIcon,
  HandTapIcon,
  HouseIcon,
  InfoIcon,
  MagnifyingGlassIcon,
  MoonStarsIcon,
  ScrollIcon,
  SparkleIcon,
  SquaresFourIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";

export type NavItem = { href: string; label: string; urdu: string; text: string; Icon: Icon };

/** The mobile tab bar: five at most, like native apps. Everything else lives under More. */
export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Home", urdu: "ہوم", text: "Your day at a glance", Icon: HouseIcon },
  { href: "/tonight", label: "Tonight", urdu: "آج رات", text: "Tonight's Taraweeh", Icon: MoonStarsIcon },
  { href: "/quran", label: "Quran", urdu: "قرآن", text: "Mushaf with translation", Icon: BookOpenTextIcon },
  { href: "/prayer", label: "Prayer", urdu: "نماز", text: "Prayer times, Sehri and Iftar", Icon: ClockIcon },
  { href: "/more", label: "More", urdu: "مزید", text: "All tools", Icon: SquaresFourIcon },
];

/**
 * Every other tool, shown on the More page and in the desktop sidebar. Noor World (the children's section)
 * is not in this list: it has its own card at the top of the sidebar, the More page and the dashboard, and
 * a button in the phone's top bar (components/kids/NoorWorldCard.tsx).
 */
export const MORE: NavItem[] = [
  { href: "/search", label: "Search the Quran", urdu: "قرآن میں تلاش", text: "Find an ayah in Urdu, Arabic or English", Icon: MagnifyingGlassIcon },
  { href: "/tracker", label: "Khatam and fasts", urdu: "ختم اور روزے", text: "Track juz read and fasts kept", Icon: CalendarCheckIcon },
  { href: "/tasbeeh", label: "Tasbeeh", urdu: "تسبیح", text: "Tap to count your dhikr", Icon: HandTapIcon },
  { href: "/qibla", label: "Qibla", urdu: "قبلہ", text: "Direction of the Kaaba", Icon: CompassIcon },
  { href: "/duas", label: "Duas and adhkar", urdu: "دعائیں اور اذکار", text: "From the Quran and Sahih al-Bukhari", Icon: HandsPrayingIcon },
  { href: "/names", label: "Names of Allah", urdu: "اسماء الحسنیٰ", text: "The 99 names, from the hadith", Icon: SparkleIcon },
  { href: "/hadith", label: "Hadith of the day", urdu: "آج کی حدیث", text: "One hadith a day and a gentle streak", Icon: ScrollIcon },
  { href: "/calendar", label: "Islamic calendar", urdu: "اسلامی کیلنڈر", text: "Hijri dates, Eid ul Fitr and Eid ul Adha", Icon: CalendarDotsIcon },
  { href: "/zakat", label: "Zakat and fitrana", urdu: "زکوٰۃ اور فطرانہ", text: "Work out zakat, fitrana and sadqa", Icon: HandCoinsIcon },
  { href: "/iftar", label: "Iftar Table", urdu: "افطار دسترخوان", text: "Share iftar with your community", Icon: ForkKnifeIcon },
  { href: "/ask", label: "Ask a Teacher", urdu: "استاد سے پوچھیں", text: "Volunteer teachers answer", Icon: ChatsCircleIcon },
  { href: "/profiles", label: "Family profiles", urdu: "گھر والوں کے پروفائل", text: "Grown-ups and children on this device", Icon: UsersThreeIcon },
  { href: "/settings", label: "Settings", urdu: "ترتیبات", text: "Theme, text size, translation, install", Icon: GearSixIcon },
  { href: "/about", label: "About and privacy", urdu: "تعارف اور رازداری", text: "Credits, privacy policy and terms", Icon: InfoIcon },
];

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Which tab is active. Pages under More light up the More tab. */
export function activeIndex(pathname: string): number {
  const index = NAV.findIndex((item) => isActive(pathname, item.href));
  if (index >= 0) return index;
  return MORE.some((item) => isActive(pathname, item.href)) ? NAV.length - 1 : -1;
}
