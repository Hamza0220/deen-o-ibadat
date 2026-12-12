"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  CheckCircleIcon,
  LockKeyIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
  UserIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import { adoptGuestProgress, readKidsProgressFor, removeKidProgress } from "@/lib/kids/progress";
import { STAGES } from "@/lib/kids/stages";
import {
  AVATARS,
  NAME_MAX,
  PROFILES_MAX,
  addProfile,
  adoptGuestAdultData,
  readProfiles,
  removeAdultData,
  removeProfile,
  serverProfiles,
  setActiveProfile,
  subscribeProfiles,
  updateProfile,
  type AvatarId,
  type Profile,
  type ProfileKind,
} from "@/lib/profiles";
import { cn } from "@/lib/cn";
import { ProfileAvatar } from "./ProfileAvatar";

/**
 * "Who's using?": the family's profiles on this device. Grown-ups and children each get a profile; every
 * child has their own Noor World journey. Profiles are a name and an icon, stored in this browser only.
 */

type Editing = { mode: "add"; kind: ProfileKind } | { mode: "edit"; profile: Profile } | null;

const KIND_TEXT: Record<ProfileKind, { title: string; ur: string; one: string; hint: string }> = {
  adult: {
    title: "Grown-ups",
    ur: "بڑے",
    one: "grown-up",
    hint: "Each grown-up keeps their own bookmarks, last-read page, khatam, fasts, qaza, tasbeeh and learned words.",
  },
  kid: { title: "Children", ur: "بچے", one: "child", hint: "Learns in Noor World, with their own progress." },
};

export function ProfilesManager() {
  const state = useSyncExternalStore(subscribeProfiles, readProfiles, serverProfiles);
  const router = useRouter();
  const [editing, setEditing] = useState<Editing>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  if (!state) return <div className="neu-raised h-64 motion-safe:animate-pulse" aria-label="Loading profiles" />;

  const full = state.profiles.length >= PROFILES_MAX;

  function use(profile: Profile) {
    setActiveProfile(profile.id);
    router.push(profile.kind === "kid" ? "/kids" : "/dashboard");
  }

  function remove(profile: Profile) {
    removeProfile(profile.id);
    if (profile.kind === "kid") removeKidProgress(profile.id);
    else removeAdultData(profile.id);
    setConfirmDelete(null);
  }

  return (
    <div className="space-y-8">
      {editing && (
        <ProfileEditor
          key={editing.mode === "edit" ? editing.profile.id : `new-${editing.kind}`}
          editing={editing}
          onDone={() => setEditing(null)}
        />
      )}

      {(["adult", "kid"] as const).map((kind) => {
        const list = state.profiles.filter((p) => p.kind === kind);
        const text = KIND_TEXT[kind];
        return (
          <section key={kind} aria-labelledby={`group-${kind}`}>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id={`group-${kind}`} className="text-xl font-semibold">
                  {text.title}{" "}
                  <span lang="ur" className="urdu-text text-base font-normal text-muted">
                    {text.ur}
                  </span>
                </h2>
                <p className="text-sm text-muted">{text.hint}</p>
              </div>
            </div>

            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((profile) => {
                const active = profile.id === state.activeId;
                const done = kind === "kid" ? readKidsProgressFor(profile.id).done.length : 0;
                return (
                  <li key={profile.id} className={cn("neu-raised flex flex-col p-5", active && "ring-2 ring-accent")}>
                    <div className="flex items-center gap-4">
                      <ProfileAvatar avatar={profile.avatar} size="lg" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-lg font-semibold">{profile.name}</p>
                        {active ? (
                          <p className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
                            <CheckCircleIcon weight="fill" aria-hidden /> Using now
                          </p>
                        ) : (
                          <p className="text-xs text-muted">{kind === "kid" ? "Child" : "Grown-up"}</p>
                        )}
                      </div>
                    </div>

                    {kind === "kid" && (
                      <div className="mt-4">
                        <div className="flex justify-between text-xs font-semibold text-muted">
                          <span>Noor World</span>
                          <span>
                            {done} of {STAGES.length} stages
                          </span>
                        </div>
                        <div
                          className="neu-inset mt-1.5 h-2.5 overflow-hidden rounded-full"
                          role="progressbar"
                          aria-label={`${profile.name}'s Noor World progress`}
                          aria-valuemin={0}
                          aria-valuemax={STAGES.length}
                          aria-valuenow={done}
                        >
                          <div
                            className="h-full rounded-full bg-[linear-gradient(90deg,#f5c451,#ffd86b)]"
                            style={{ width: `${(done / STAGES.length) * 100}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {confirmDelete === profile.id ? (
                      <div role="alertdialog" aria-labelledby={`delete-${profile.id}`} className="neu-inset mt-4 p-3">
                        <p id={`delete-${profile.id}`} className="text-sm leading-6">
                          Delete {profile.name}&apos;s profile?
                          {kind === "kid"
                            ? " Their Noor World progress on this device is deleted too."
                            : " Their bookmarks, khatam, fasts, qaza and tasbeeh on this device are deleted too."}{" "}
                          This cannot be undone.
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => remove(profile)}
                            className="neu-raised-sm neu-press inline-flex min-h-11 items-center gap-2 border border-danger/40 px-4 text-sm font-bold text-danger"
                          >
                            <TrashIcon size={16} weight="bold" aria-hidden /> Yes, delete
                          </button>
                          <button
                            type="button"
                            autoFocus
                            onClick={() => setConfirmDelete(null)}
                            className="neu-raised-sm neu-press inline-flex min-h-11 items-center px-4 text-sm font-semibold"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
                        <button
                          type="button"
                          onClick={() => use(profile)}
                          className="metal-gold inline-flex min-h-11 flex-1 items-center justify-center rounded-[var(--radius-control)] px-4 text-sm font-semibold"
                        >
                          {kind === "kid" ? "Start learning" : active ? "Open the app" : "Use this profile"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing({ mode: "edit", profile })}
                          aria-label={`Edit ${profile.name}`}
                          className="neu-raised-sm neu-press grid min-h-11 min-w-11 place-items-center rounded-[var(--radius-control)] text-muted"
                        >
                          <PencilSimpleIcon size={18} aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(profile.id)}
                          aria-label={`Delete ${profile.name}`}
                          className="neu-raised-sm neu-press grid min-h-11 min-w-11 place-items-center rounded-[var(--radius-control)] text-danger"
                        >
                          <TrashIcon size={18} aria-hidden />
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}

              {!full && (
                <li>
                  <button
                    type="button"
                    onClick={() => setEditing({ mode: "add", kind })}
                    className="flex h-full min-h-40 w-full flex-col items-center justify-center gap-2 rounded-[var(--radius-card,1.5rem)] border-2 border-dashed border-line p-5 text-muted transition-colors hover:border-accent hover:text-text"
                  >
                    <span className="neu-raised-sm grid size-12 place-items-center rounded-full">
                      <PlusIcon size={22} weight="bold" aria-hidden />
                    </span>
                    <span className="font-semibold">Add a {text.one}</span>
                  </button>
                </li>
              )}
            </ul>
          </section>
        );
      })}

      {full && <p className="text-sm text-muted">A device can hold up to {PROFILES_MAX} profiles.</p>}

      <aside className="neu-inset flex gap-3 p-5 text-sm leading-6">
        <LockKeyIcon size={22} weight="duotone" className="mt-0.5 shrink-0 text-accent" aria-hidden />
        <p>
          <strong>Private to this device.</strong> Profiles are just a name and an icon, saved in this browser. Nothing
          is sent to us or anyone else, and there are no accounts or passwords. A nickname is fine. To remove
          everything, use &quot;Clear my data on this device&quot; in Settings.
        </p>
      </aside>
    </div>
  );
}

/** Add or edit one profile: a name and an icon. */
function ProfileEditor({ editing, onDone }: { editing: NonNullable<Editing>; onDone: () => void }) {
  const kind = editing.mode === "add" ? editing.kind : editing.profile.kind;
  const [name, setName] = useState(editing.mode === "edit" ? editing.profile.name : "");
  const [avatar, setAvatar] = useState<AvatarId>(
    editing.mode === "edit" ? editing.profile.avatar : kind === "kid" ? "star" : "moon",
  );
  const [error, setError] = useState("");
  const nameId = useId();
  const errorId = useId();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Please write a name.");
      return;
    }
    if (editing.mode === "edit") {
      updateProfile(editing.profile.id, { name, avatar });
    } else {
      const current = readProfiles().profiles;
      const firstKid = kind === "kid" && !current.some((p) => p.kind === "kid");
      const firstAdult = kind === "adult" && !current.some((p) => p.kind === "adult");
      const profile = addProfile(kind, name, avatar);
      // The first child / first grown-up keeps whatever was recorded on this device before profiles existed.
      if (profile && firstKid) adoptGuestProgress(profile.id);
      if (profile && firstAdult) adoptGuestAdultData(profile.id);
    }
    onDone();
  }

  const title =
    editing.mode === "edit" ? `Edit ${editing.profile.name}` : kind === "kid" ? "Add a child" : "Add a grown-up";

  return (
    <form onSubmit={submit} aria-labelledby="editor-title" className="neu-raised p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="metal-gold grid size-11 place-items-center rounded-xl">
          {kind === "kid" ? <UsersThreeIcon size={22} aria-hidden /> : <UserIcon size={22} aria-hidden />}
        </span>
        <h2 id="editor-title" className="text-xl font-semibold">
          {title}
        </h2>
      </div>

      <label htmlFor={nameId} className="mt-5 block text-sm font-semibold">
        Name or nickname
      </label>
      <input
        id={nameId}
        autoFocus
        value={name}
        maxLength={NAME_MAX}
        autoComplete="off"
        onChange={(e) => {
          setName(e.target.value);
          setError("");
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="neu-inset mt-2 block min-h-12 w-full max-w-sm rounded-[var(--radius-control)] bg-transparent px-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-accent"
      />
      {error && (
        <p id={errorId} className="mt-2 text-sm font-semibold text-danger">
          {error}
        </p>
      )}

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold">Choose an icon</legend>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup">
          {AVATARS.map((id) => {
            const chosen = id === avatar;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={chosen}
                aria-label={id}
                onClick={() => setAvatar(id)}
                className={cn(
                  "grid size-12 place-items-center rounded-full transition-transform",
                  chosen ? "scale-110 ring-[3px] ring-accent ring-offset-2 ring-offset-[var(--bg)]" : "opacity-80 hover:opacity-100",
                )}
              >
                <ProfileAvatar avatar={id} size="md" />
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-6 flex flex-wrap gap-2">
        <button type="submit" className="metal-gold inline-flex min-h-11 items-center rounded-[var(--radius-control)] px-5 text-sm font-semibold">
          {editing.mode === "edit" ? "Save" : "Add profile"}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="neu-raised-sm neu-press inline-flex min-h-11 items-center rounded-[var(--radius-control)] px-5 text-sm font-semibold"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
