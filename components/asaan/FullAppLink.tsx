"use client";

import Link from "next/link";
import { SquaresFourIcon } from "@phosphor-icons/react";
import { markLeftAsaan } from "@/lib/asaan";
import { FOCUS } from "./ui";

/** "Full app" in the Asaan header. Remembers for this visit, so the start switch does not bring them back. */
export function FullAppLink() {
  return (
    <Link
      href="/dashboard"
      onClick={markLeftAsaan}
      className={`inline-flex min-h-14 items-center gap-2 rounded-2xl border-2 border-[#d9cdb3] bg-white px-4 text-lg font-bold ${FOCUS}`}
    >
      <SquaresFourIcon size={24} weight="bold" aria-hidden />
      Full app
      <span lang="ur" className="urdu-text hidden text-lg font-normal sm:inline">
        مکمل ایپ
      </span>
    </Link>
  );
}
