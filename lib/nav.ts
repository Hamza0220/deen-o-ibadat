import {
  ArrowCounterClockwiseIcon,
  BookOpenTextIcon,
  CalendarCheckIcon,
  CalendarDotsIcon,
  BuildingsIcon,
  ChatsCircleIcon,
  ClockIcon,
  CompassIcon,
  ForkKnifeIcon,
  GearSixIcon,
  GiftIcon,
  HandCoinsIcon,
  HandsPrayingIcon,
  HandTapIcon,
  HeartbeatIcon,
  HouseIcon,
  InfoIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  MoonStarsIcon,
  ScrollIcon,
  SparkleIcon,
  SquaresFourIcon,
  StarFourIcon,
  TextAaIcon,
  UsersFourIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";

/** Sections of the tools list, so the sidebar can fold them away instead of showing one long list */
export const NAV_GROUPS = [
  { id: "ramadan", label: "Ramadan" },
  { id: "worship", label: "Worship" },
  { id: "learn", label: "Learn and ask" },
  { id: "app", label: "Family and app" },
] as const;
export type NavGroup = (typeof NAV_GROUPS)[number]["id"];

export type NavItem = { href: string; label: string; urdu: string; text: string; Icon: Icon; group?: NavGroup };

/** The mobile tab bar: five at most, like native apps. Everything else lives under More. */
export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Home", urdu: "ہوم", text: "Your day at a glance", Icon: HouseIcon },
  { href: "/tonight", label: "Tonight", urdu: "آج رات", text: "Tonight's Taraweeh", Icon: MoonStarsIcon },
  { href: "/quran", label: "Quran", urdu: "قرآن", text: "Mushaf with translation", Icon: BookOpenTextIcon },
  { href: "/prayer", label: "Prayer", urdu: "نماز", text: "Prayer times, Sehri and Iftar", Icon: ClockIcon },
  { href: "/more", label: "More", urdu: "مزید", text: "All tools", Icon: SquaresFourIcon },
];

/**
 * Every other tool, in groups: shown on the More page and, folded by group, in the desktop sidebar. On wide
 * screens the "app" group lives in the right-hand rail instead (components/app/RightRail.tsx). Noor World (the
 * children's section) is not in this list: it has its own card at the top of the sidebar, the More page and the dashboard, and
 * a button in the phone's top bar (components/kids/NoorWorldCard.tsx).
 */
export const MORE: NavItem[] = [
  { href: "/ramadan", label: "Ramadan welcome", urdu: "خوش آمدید رمضان", text: "Countdown to the first night, and getting ready", Icon: MoonIcon, group: "ramadan" },
  { href: "/khatam", label: "Family khatam", urdu: "مل کر ختم", text: "Share one link, each person takes a juz", Icon: UsersFourIcon, group: "ramadan" },
  { href: "/tracker", label: "Khatam and fasts", urdu: "ختم اور روزے", text: "Track juz read and fasts kept", Icon: CalendarCheckIcon, group: "ramadan" },
  { href: "/nights", label: "Ramadan nights", urdu: "رمضان کی راتیں", text: "The three tens, Laylat al-Qadr, Shab-e-Barat", Icon: StarFourIcon, group: "ramadan" },
  { href: "/itikaf", label: "I'tikaf", urdu: "اعتکاف", text: "Find a mosque and see who is sitting", Icon: BuildingsIcon, group: "ramadan" },
  { href: "/calendar", label: "Islamic calendar", urdu: "اسلامی کیلنڈر", text: "Hijri dates, Eid ul Fitr and Eid ul Adha", Icon: CalendarDotsIcon, group: "ramadan" },
  { href: "/qaza", label: "Missed fasts", urdu: "قضا روزے", text: "Make up missed fasts, and fidya", Icon: ArrowCounterClockwiseIcon, group: "ramadan" },
  { href: "/zakat", label: "Zakat and fitrana", urdu: "زکوٰۃ اور فطرانہ", text: "Work out zakat, fitrana and sadqa", Icon: HandCoinsIcon, group: "ramadan" },
  { href: "/sehat", label: "Fasting and health", urdu: "روزہ اور صحت", text: "Official guidance, and when to ask a doctor", Icon: HeartbeatIcon, group: "ramadan" },
  { href: "/eid", label: "Eid ul Fitr", urdu: "عید الفطر", text: "When Eid is, fitrana, and the Sunnah of the day", Icon: GiftIcon, group: "ramadan" },
  { href: "/iftar", label: "Iftar Table", urdu: "افطار دسترخوان", text: "Share iftar with your community", Icon: ForkKnifeIcon, group: "ramadan" },
  { href: "/duas", label: "Duas and adhkar", urdu: "دعائیں اور اذکار", text: "From the Quran and Sahih al-Bukhari", Icon: HandsPrayingIcon, group: "worship" },
  { href: "/names", label: "Names of Allah", urdu: "اسماء الحسنیٰ", text: "The 99 names, from the hadith", Icon: SparkleIcon, group: "worship" },
  { href: "/tasbeeh", label: "Tasbeeh", urdu: "تسبیح", text: "Tap to count your dhikr", Icon: HandTapIcon, group: "worship" },
  { href: "/qibla", label: "Qibla", urdu: "قبلہ", text: "Direction of the Kaaba", Icon: CompassIcon, group: "worship" },
  { href: "/search", label: "Search the Quran", urdu: "قرآن میں تلاش", text: "Find an ayah in Urdu, Arabic or English", Icon: MagnifyingGlassIcon, group: "learn" },
  { href: "/hadith", label: "Hadith of the day", urdu: "آج کی حدیث", text: "One hadith a day and a gentle streak", Icon: ScrollIcon, group: "learn" },
  { href: "/ask", label: "Ask a Teacher", urdu: "استاد سے پوچھیں", text: "Volunteer teachers answer", Icon: ChatsCircleIcon, group: "learn" },
  { href: "/asaan", label: "Asaan mode", urdu: "آسان موڈ", text: "Large text and big buttons, for elders", Icon: TextAaIcon, group: "app" },
  { href: "/profiles", label: "Family profiles", urdu: "گھر والوں کے پروفائل", text: "Grown-ups and children on this device", Icon: UsersThreeIcon, group: "app" },
  { href: "/settings", label: "Settings", urdu: "ترتیبات", text: "Theme, text size, translation, install", Icon: GearSixIcon, group: "app" },
  { href: "/about", label: "About and privacy", urdu: "تعارف اور رازداری", text: "Credits, privacy policy and terms", Icon: InfoIcon, group: "app" },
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
