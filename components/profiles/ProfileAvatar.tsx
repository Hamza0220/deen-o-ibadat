import {
  BirdIcon,
  BookOpenIcon,
  DropIcon,
  FeatherIcon,
  FlowerLotusIcon,
  LampIcon,
  LeafIcon,
  MoonStarsIcon,
  PlanetIcon,
  StarIcon,
  SunIcon,
  TreeIcon,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import { AVATAR_COLORS, type AvatarId } from "@/lib/profiles";
import { cn } from "@/lib/cn";

/** Avatar icons: things from nature and the night sky. Never faces or people. */
export const AVATAR_ICONS: Record<AvatarId, Icon> = {
  moon: MoonStarsIcon,
  star: StarIcon,
  sun: SunIcon,
  lamp: LampIcon,
  tree: TreeIcon,
  flower: FlowerLotusIcon,
  bird: BirdIcon,
  leaf: LeafIcon,
  planet: PlanetIcon,
  feather: FeatherIcon,
  book: BookOpenIcon,
  drop: DropIcon,
};

const SIZES = { sm: "size-9", md: "size-12", lg: "size-20" } as const;
const ICON_SIZES = { sm: 18, md: 24, lg: 40 } as const;

/** A round, softly lit badge with the profile's icon on its own colour. */
export function ProfileAvatar({
  avatar,
  size = "md",
  className,
}: {
  avatar: AvatarId;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const AvatarIcon = AVATAR_ICONS[avatar];
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full text-[#2a2350] shadow-[inset_0_2px_0_rgba(255,255,255,0.55),inset_0_-3px_0_rgba(0,0,0,0.12),0_4px_10px_-4px_rgba(0,0,0,0.35)]",
        SIZES[size],
        className,
      )}
      style={{ background: AVATAR_COLORS[avatar] }}
    >
      <AvatarIcon size={ICON_SIZES[size]} weight="duotone" />
    </span>
  );
}
