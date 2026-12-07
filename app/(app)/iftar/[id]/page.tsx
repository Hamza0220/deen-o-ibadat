import { Suspense } from "react";
import { PublicEventPage } from "@/components/iftar/PublicEventPage";
import { IftarShell } from "@/components/iftar/IftarShell";
import { LoadingState } from "@/components/iftar/IftarUI";

export default function IftarEventRoute({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<IftarShell><LoadingState /></IftarShell>}><EventContent params={params} /></Suspense>;
}

async function EventContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PublicEventPage id={id} />;
}
