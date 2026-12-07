import { Suspense } from "react";
import { AdminEventPage } from "@/components/iftar/AdminEventPage";
import { IftarShell } from "@/components/iftar/IftarShell";
import { LoadingState } from "@/components/iftar/IftarUI";

type RouteProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
};

export default function IftarAdminRoute(props: RouteProps) {
  return <Suspense fallback={<IftarShell><LoadingState label="Loading admin preview…" /></IftarShell>}><AdminContent {...props} /></Suspense>;
}

async function AdminContent({ params, searchParams }: RouteProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const markerValue = query.token;
  return <AdminEventPage id={id} marker={Array.isArray(markerValue) ? markerValue[0] : markerValue} />;
}
