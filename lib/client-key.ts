import "server-only";
import { createHash } from "node:crypto";

/**
 * A short, one-way key for the visitor behind a request, used only for rate
 * limits. The IP address itself is never stored or logged: it is hashed with a
 * server-side pepper, so the key cannot be turned back into an address.
 */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
  const pepper = process.env.TOKEN_PEPPER?.trim() || "dio-local-dev";
  return createHash("sha256").update(`${pepper}:${ip}`).digest("hex").slice(0, 24);
}
