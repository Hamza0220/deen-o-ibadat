"use client";

import { useCallback, useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowClockwiseIcon,
  BookOpenTextIcon,
  CheckIcon,
  CopyIcon,
  ShareNetworkIcon,
  SparkleIcon,
} from "@phosphor-icons/react";
import { InlineNotice, Panel, PrimaryButton, QuietButton, SecondaryButton } from "@/components/iftar/IftarUI";
import { cn } from "@/lib/cn";
import { ApiError, apiFetch, jsonBody } from "@/lib/api-client";
import {
  JUZ_COUNT,
  forgetAllJuz,
  forgetCircle,
  forgetJuz,
  readMyCircles,
  rememberCircle,
  serverMyCircles,
  subscribeMyCircles,
  type KhatamJuz,
  type KhatamView,
} from "@/lib/khatam";
import { KhatamRing } from "./KhatamRing";

/**
 * One family khatam, opened from its shared link. Everyone sees the ring and who holds which juz; anyone with the
 * link can take a free juz with their first name. The keys this device holds (for its own juz, and the starter's
 * key) unlock "mark as read", "give back", and the starter's controls. The page refreshes itself every 30 seconds.
 */

const NAME_KEY = "dio:v1:khatam-name";
const REFRESH_MS = 30_000;

function savedName(): string {
  try {
    return window.localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

export function KhatamCircle({ id }: { id: string }) {
  const router = useRouter();
  const mineAll = useSyncExternalStore(subscribeMyCircles, readMyCircles, serverMyCircles);
  const [view, setView] = useState<KhatamView | null>(null);
  const [failure, setFailure] = useState<{ message: string; status: number } | null>(null);
  const [picking, setPicking] = useState<number | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [confirmClose, setConfirmClose] = useState(false);

  const load = useCallback(async () => {
    try {
      const next = await apiFetch<KhatamView>(`/api/khatam/${id}`);
      setView(next);
      setFailure(null);
      // A manager link (?key=) hands the starter's key to this device once, then leaves the address bar.
      const key = new URL(window.location.href).searchParams.get("key");
      if (key) {
        rememberCircle(id, next.circle.title, { admin: key });
        window.history.replaceState(null, "", `/khatam/${id}`);
      }
    } catch (e) {
      setFailure({
        message: e instanceof Error ? e.message : "Something went wrong.",
        status: e instanceof ApiError ? e.status : 0,
      });
    }
  }, [id]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const timer = setInterval(() => document.visibilityState === "visible" && load(), REFRESH_MS);
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  const mine = mineAll?.find((c) => c.id === id);
  const myJuz = new Set(Object.keys(mine?.juz ?? {}).map(Number));
  const admin = mine?.admin;

  if (failure && !view) {
    const setup = failure.status === 503 || failure.status === 500;
    return (
      <Panel className="grid gap-4">
        <InlineNotice tone="warning">
          {setup ? "Family khatam is not available just now. Please try again a little later." : failure.message}
        </InlineNotice>
        <div className="flex flex-wrap gap-2">
          <SecondaryButton type="button" onClick={() => load()}>
            Try again
          </SecondaryButton>
          <Link href="/khatam" className="inline-flex min-h-11 items-center px-3 text-sm font-semibold underline underline-offset-4">
            Back to family khatam
          </Link>
        </div>
      </Panel>
    );
  }
  if (!view || !mineAll) return <div className="neu-raised h-96 motion-safe:animate-pulse" aria-label="Loading the khatam" />;

  const byNumber = new Map(view.juz.map((j) => [j.juz, j]));
  const read = view.juz.filter((j) => j.status === "read").length;
  const done = read === JUZ_COUNT;
  const typedName = name ?? savedName();
  const url = typeof window === "undefined" ? "" : `${window.location.origin}/khatam/${id}`;

  /** Runs one request, shows its error, and reloads the khatam. */
  async function act(run: () => Promise<void>) {
    setBusy(true);
    setNotice("");
    try {
      await run();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
      await load();
    }
  }

  function take(event: FormEvent, juz: number) {
    event.preventDefault();
    if (!adult) return setNotice("Please confirm that you are an adult.");
    void act(async () => {
      const result = await apiFetch<{ juz: KhatamJuz; token: string }>(`/api/khatam/${id}/juz`, {
        method: "POST",
        body: jsonBody({ juz, first_name: typedName, adult: true }),
      });
      rememberCircle(id, view!.circle.title, { juz: { [juz]: result.token } });
      try {
        window.localStorage.setItem(NAME_KEY, typedName.trim());
      } catch {}
      setPicking(null);
      setNotice(`Juz ${juz} is yours. May Allah make it easy for you.`);
    });
  }

  function change(juz: number, action: "read" | "unread" | "release") {
    const token = mine?.juz[String(juz)] ?? admin;
    if (!token) return;
    void act(async () => {
      await apiFetch(`/api/khatam/${id}/juz/${juz}`, { method: "PATCH", body: jsonBody({ token, action }) });
      if (action === "release") forgetJuz(id, juz);
    });
  }

  function starter(action: "new_round" | "close") {
    if (!admin) return;
    void act(async () => {
      await apiFetch(`/api/khatam/${id}`, { method: "PATCH", body: jsonBody({ token: admin, action }) });
      if (action === "close") {
        forgetCircle(id);
        router.push("/khatam");
      } else {
        forgetAllJuz(id);
        setNotice("A new khatam has begun. Every juz is free again.");
      }
    });
  }

  async function share() {
    if (navigator.share) {
      await navigator.share({ title: view!.circle.title, url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Link copied.");
    } catch {
      setNotice("Copying did not work here. Please copy the address from the address bar.");
    }
  }

  return (
    <div className="grid gap-6">
      {/* The ring and the numbers */}
      <Panel className="grid items-center gap-6 md:grid-cols-[auto_minmax(0,1fr)]">
        <KhatamRing juz={view.juz} mine={myJuz} size={230} />
        <div className="min-w-0">
          <h2 className="font-display-tight text-3xl font-semibold [overflow-wrap:anywhere]">{view.circle.title}</h2>
          <p className="mt-1 text-sm text-muted">
            {view.circle.first_name ? `Started by ${view.circle.first_name}` : "A family khatam"}
            {view.circle.rounds_done > 0 &&
              ` · ${view.circle.rounds_done} ${view.circle.rounds_done === 1 ? "khatam" : "khatams"} completed`}
          </p>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
            {(
              [
                ["Read", read],
                ["Being read", view.juz.length - read],
                ["Free", JUZ_COUNT - view.juz.length],
              ] as const
            ).map(([label, n]) => (
              <div key={label} className="neu-inset px-2 py-3">
                <dd className="text-2xl font-semibold tabular-nums">{n}</dd>
                <dt className="text-xs text-muted">{label}</dt>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <SecondaryButton type="button" onClick={share}>
              <ShareNetworkIcon size={18} className="me-2" aria-hidden /> Share the link
            </SecondaryButton>
            <QuietButton type="button" onClick={() => void load()}>
              <ArrowClockwiseIcon size={18} className="me-2" aria-hidden /> Refresh
            </QuietButton>
          </div>
        </div>
      </Panel>

      {done && (
        <Panel className="text-center">
          <SparkleIcon size={36} weight="fill" className="mx-auto text-accent" aria-hidden />
          <p className="font-display-tight mt-2 text-2xl font-semibold">MashaAllah, the whole Quran has been read together</p>
          <p className="mt-1 text-muted">May Allah accept it from everyone who read.</p>
          {admin && (
            <PrimaryButton type="button" disabled={busy} onClick={() => starter("new_round")} className="mt-4">
              Start the next khatam
            </PrimaryButton>
          )}
        </Panel>
      )}

      <p aria-live="polite" className={cn("text-sm font-semibold", !notice && "sr-only")}>
        {notice}
      </p>

      {/* The 30 juz */}
      <section aria-labelledby="juz-title">
        <h2 id="juz-title" className="font-display-tight mb-3 text-2xl font-semibold">
          The 30 juz{" "}
          <span lang="ur" className="urdu-text text-xl font-normal text-muted">
            تیس پارے
          </span>
        </h2>
        <ul className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {Array.from({ length: JUZ_COUNT }, (_, i) => {
            const n = i + 1;
            const j = byNumber.get(n);
            const isMine = myJuz.has(n);
            const canChange = isMine || !!admin;
            return (
              <li
                key={n}
                className={cn(
                  "flex min-h-32 flex-col gap-2 p-4",
                  j?.status === "read" ? "neu-inset" : "neu-raised-sm",
                  isMine && "ring-2 ring-[var(--accent)]",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold">
                    Juz {n}
                    {isMine && <span className="ms-2 text-xs font-semibold text-accent">Yours</span>}
                  </p>
                  {j?.status === "read" && (
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-contrast)]">
                      <CheckIcon size={14} weight="bold" aria-hidden />
                    </span>
                  )}
                </div>
                <p className="text-sm text-muted">
                  {!j ? "Free" : j.status === "read" ? `Read by ${j.first_name}` : `${j.first_name} is reading`}
                </p>

                {/* Free: take it */}
                {!j && picking !== n && (
                  <SecondaryButton type="button" onClick={() => setPicking(n)} className="mt-auto">
                    Take this juz
                  </SecondaryButton>
                )}
                {!j && picking === n && (
                  <form onSubmit={(e) => take(e, n)} className="mt-auto grid gap-2">
                    <label className="text-sm font-semibold" htmlFor={`name-${n}`}>
                      Your first name
                    </label>
                    <input
                      id={`name-${n}`}
                      value={typedName}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={40}
                      autoComplete="given-name"
                      required
                      className="neu-inset min-h-11 w-full min-w-0 px-3 text-base focus-visible:outline-2 focus-visible:outline-accent"
                    />
                    <label className="flex items-start gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={adult}
                        onChange={(e) => setAdult(e.target.checked)}
                        className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]"
                      />
                      I am an adult
                    </label>
                    <div className="flex gap-2">
                      <PrimaryButton type="submit" disabled={busy || !typedName.trim()} className="flex-1">
                        Take it
                      </PrimaryButton>
                      <QuietButton type="button" onClick={() => setPicking(null)}>
                        Cancel
                      </QuietButton>
                    </div>
                  </form>
                )}

                {/* Taken: read it, mark it, give it back */}
                {j && (isMine || canChange) && (
                  <div className="mt-auto flex flex-wrap gap-2">
                    {isMine && (
                      <Link
                        href={`/tonight/${n}`}
                        className="neu-raised-sm neu-press inline-flex min-h-11 items-center gap-1.5 px-3 text-sm font-semibold"
                      >
                        <BookOpenTextIcon size={18} aria-hidden /> Read juz {n}
                      </Link>
                    )}
                    {isMine && j.status === "taken" && (
                      <PrimaryButton type="button" disabled={busy} onClick={() => change(n, "read")}>
                        Mark as read
                      </PrimaryButton>
                    )}
                    {isMine && j.status === "read" && (
                      <QuietButton type="button" disabled={busy} onClick={() => change(n, "unread")}>
                        Not read yet
                      </QuietButton>
                    )}
                    {canChange && j.status === "taken" && (
                      <QuietButton type="button" disabled={busy} onClick={() => change(n, "release")}>
                        {isMine ? "Give it back" : "Free this juz"}
                      </QuietButton>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* The starter's controls */}
      {admin && (
        <Panel className="grid gap-3">
          <h2 className="font-semibold">You started this khatam</h2>
          <p className="text-sm text-muted">
            You can free a juz that someone could not read, start the next khatam once all 30 are read, or close it.
            Closing deletes the khatam and every name in it.
          </p>
          <div className="flex flex-wrap gap-2">
            <SecondaryButton
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(`${url}?key=${encodeURIComponent(admin)}`);
                  setNotice("Manager link copied. Keep it private.");
                } catch {
                  setNotice("Copying did not work here.");
                }
              }}
            >
              <CopyIcon size={18} className="me-2" aria-hidden /> Copy my manager link
            </SecondaryButton>
            {confirmClose ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => starter("close")}
                  className="min-h-11 rounded-[var(--radius-control)] px-4 text-sm font-semibold text-danger"
                >
                  Yes, close and delete it
                </button>
                <QuietButton type="button" onClick={() => setConfirmClose(false)}>
                  Keep it
                </QuietButton>
              </>
            ) : (
              <QuietButton type="button" onClick={() => setConfirmClose(true)}>
                Close the khatam
              </QuietButton>
            )}
          </div>
        </Panel>
      )}
    </div>
  );
}
