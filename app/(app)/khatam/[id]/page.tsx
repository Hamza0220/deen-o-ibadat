import { Suspense } from "react";
import Link from "next/link";
import { PageTransition } from "@/components/app/PageTransition";
import { KhatamCircle } from "@/components/khatam/KhatamCircle";

export const metadata = { title: "Family khatam", robots: { index: false } };

/** A shared family khatam, opened from its link. The data is loaded in the browser (it changes as people read). */
export default function KhatamCirclePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <PageTransition>
      <Link href="/khatam" className="mb-4 inline-flex min-h-11 items-center text-sm font-semibold text-muted underline underline-offset-4">
        ← Family khatam
      </Link>
      <Suspense fallback={<div className="neu-raised h-96 motion-safe:animate-pulse" aria-label="Loading the khatam" />}>
        <Circle params={params} />
      </Suspense>
    </PageTransition>
  );
}

async function Circle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <KhatamCircle id={id} />;
}
