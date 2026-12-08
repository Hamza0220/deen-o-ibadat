"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { UserCircleIcon } from "@phosphor-icons/react";
import { activeProfile, readProfiles, serverProfiles, subscribeProfiles } from "@/lib/profiles";
import { cn } from "@/lib/cn";
import { ProfileAvatar } from "./ProfileAvatar";

/**
 * Who is using the app right now, with a link to switch. The sidebar shows the name; the phone top bar shows
 * only the avatar. Profiles live on this device only.
 */
export function ProfileChip({ compact = false, className }: { compact?: boolean; className?: string }) {
  const state = useSyncExternalStore(subscribeProfiles, readProfiles, serverProfiles);
  const profile = activeProfile(state);
  const label = profile ? `Profile: ${profile.name}. Switch or manage profiles` : "Family profiles";

  if (compact) {
    return (
      <Link
        href="/profiles"
        aria-label={label}
        className={cn("neu-raised-sm neu-press grid h-11 w-11 place-items-center rounded-full text-muted", className)}
      >
        {profile ? <ProfileAvatar avatar={profile.avatar} size="sm" /> : <UserCircleIcon size={24} weight="light" aria-hidden />}
      </Link>
    );
  }

  return (
    <Link
      href="/profiles"
      aria-label={label}
      className={cn(
        "flex min-h-12 items-center gap-3 rounded-[var(--radius-control)] px-2 text-sm font-semibold text-muted transition-colors hover:bg-raised hover:text-text",
        className,
      )}
    >
      {profile ? (
        <ProfileAvatar avatar={profile.avatar} size="sm" />
      ) : (
        <span className="neu-inset grid size-9 place-items-center rounded-full">
          <UserCircleIcon size={22} weight="light" aria-hidden />
        </span>
      )}
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-text">{profile ? profile.name : "Who's using?"}</span>
        <span className="block text-xs font-medium">{profile ? "Switch profile" : "Add family profiles"}</span>
      </span>
    </Link>
  );
}
