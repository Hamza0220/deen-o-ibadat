import type { ReactNode } from "react";
import { IconBadge } from "./IconBadge";

/** Shown when a list has nothing yet. Never leave the screen blank. */
export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon: ReactNode;
  title: string;
  message?: string;
  action?: ReactNode;
}) {
  return (
    <div className="neu-inset flex flex-col items-center px-6 py-10 text-center">
      <IconBadge size="lg">{icon}</IconBadge>
      <p className="mt-4 font-display-tight text-2xl font-semibold">{title}</p>
      {message && <p className="mt-2 max-w-sm text-sm leading-6 text-muted">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
