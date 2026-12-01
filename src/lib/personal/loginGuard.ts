// Login lockout for /personal: after too many wrong passwords from one network, that network
// is blocked for a while. Counters live in the private Blob store (serverless memory is not
// shared between requests), keyed by a hash of the IP so no raw address is stored.
import { createHash } from "node:crypto";

export const MAX_FAILS = 8;
export const WINDOW_MS = 30 * 60 * 1000; // failures counted over 30 min
export const LOCK_MS = 30 * 60 * 1000; // then blocked for 30 min

export type Attempts = { fails: number; first: number; lockedUntil: number };

export const NO_ATTEMPTS: Attempts = { fails: 0, first: 0, lockedUntil: 0 };

export function isLocked(rec: Attempts | null, now: number): boolean {
  return Boolean(rec && rec.lockedUntil > now);
}

/** The record after one more wrong password (pure: returns a new object). */
export function afterFailure(rec: Attempts | null, now: number): Attempts {
  const base = rec && now - rec.first < WINDOW_MS ? rec : { ...NO_ATTEMPTS, first: now };
  const fails = base.fails + 1;
  return { fails, first: base.first, lockedUntil: fails >= MAX_FAILS ? now + LOCK_MS : base.lockedUntil };
}

/** Validates untrusted stored JSON. */
export function parseAttempts(raw: unknown): Attempts | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  return { fails: num(r.fails), first: num(r.first), lockedUntil: num(r.lockedUntil) };
}

/** First address in x-forwarded-for (set by Vercel), hashed. */
export function clientKey(headers: Headers): string {
  const ip = (headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  return createHash("sha256").update(`personal-login:${ip}`).digest("hex").slice(0, 32);
}
