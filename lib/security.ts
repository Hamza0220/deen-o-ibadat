import "server-only";
import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

/**
 * Tokens and passcodes (docs/technical-spec.md §10).
 * - Admin links and session cookies: 32 random bytes, base64url. Only
 *   SHA-256(token + TOKEN_PEPPER) is stored, compared in constant time.
 * - Teacher passcodes: scrypt with a random salt per teacher, stored "salt:hash".
 */

const scrypt = promisify(scryptCallback) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

function pepper(): string {
  const value = process.env.TOKEN_PEPPER?.trim();
  if (!value) throw new Error("TOKEN_PEPPER is not set.");
  return value;
}

export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(`${token}${pepper()}`).digest("hex");
}

/** Constant-time check of a token against a stored hash. */
export function tokenMatches(token: string, storedHash: string): boolean {
  if (typeof token !== "string" || token.length < 20 || token.length > 100) return false;
  const a = Buffer.from(hashToken(token), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function hashPasscode(passcode: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(passcode, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export async function verifyPasscode(passcode: string, stored: string): Promise<boolean> {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(passcode, Buffer.from(saltHex, "hex"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
