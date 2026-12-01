// Server-only helpers for the private /personal area: password check, signed session
// cookie, and decryption of the health dossier. Nothing here may be imported by a
// client component — the repo is public and the dossier must never reach the bundle.
import "server-only";
import { createDecipheriv, createHash, createHmac, timingSafeEqual } from "node:crypto";
import encrypted from "./health.enc.json";
import type { HealthData } from "./types";

export const SESSION_COOKIE = "raw_personal";
export const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  // lax, not strict: opening the area from a WhatsApp link must not look signed out.
  // Cross-site POST/PUT still never carry the cookie, and every write is a same-origin fetch.
  sameSite: "lax" as const,
  path: "/",
};
export const SESSION_MAX_AGE_S = 60 * 60 * 24 * 180; // 180 days: the phone app stays signed in

function dataKey(): Buffer | null {
  const hex = (process.env.PERSONAL_DATA_KEY || "").trim();
  return /^[0-9a-f]{64}$/i.test(hex) ? Buffer.from(hex, "hex") : null;
}

function safeEqualHex(a: string, b: string): boolean {
  const ab = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ab.length === bb.length && ab.length > 0 && timingSafeEqual(ab, bb);
}

/** True when the area is fully configured (key + at least one accepted owner password hash). */
export function isConfigured(): boolean {
  return dataKey() !== null && acceptedHashes().length > 0;
}

function acceptedHashes(): string[] {
  return (process.env.PERSONAL_PASS_SHA256 || "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter((h) => /^[0-9a-f]{64}$/.test(h));
}

export function checkPassword(password: string): boolean {
  const hash = createHash("sha256").update(password, "utf8").digest("hex");
  // Compare against every accepted hash without short-circuiting.
  return acceptedHashes().reduce((ok, h) => safeEqualHex(hash, h) || ok, false);
}

// Sessions are signed with a key derived from the data key, never the data key itself.
function sign(payload: string, key: Buffer): string {
  // Changing PERSONAL_SESSION_EPOCH in Vercel signs every phone out (sessions and open invites).
  const epoch = (process.env.PERSONAL_SESSION_EPOCH || "").trim();
  const sessionKey = createHmac("sha256", key).update(`personal-session-key-v1${epoch ? `:${epoch}` : ""}`).digest();
  return createHmac("sha256", sessionKey).update(payload).digest("hex");
}

/** The dossier owner. Everyone else only gets the Calistenia area with their own progress. */
export const OWNER_ID = "andre";

export type Viewer = { id: string; owner: boolean };

/** Other names André types at the login that must open his own account, not a guest one. */
const OWNER_ALIASES = new Set([OWNER_ID, "rawandre"]);

/**
 * "André Raw" → "andre", "Diana" → "diana", "Rawandre" or an email "rawandre@…" → "andre".
 * An email logs in by the part before the @. Returns null for anything unusable as an id.
 */
export function userId(raw: string): string | null {
  const first = raw.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase().split(/\s+/)[0] ?? "";
  const local = first.split("@")[0];
  if (!/^[a-z0-9-]{2,24}$/.test(local)) return null;
  return OWNER_ALIASES.has(local) ? OWNER_ID : local;
}

// Signed "<purpose>.<user>.<expires>.<sig>" tokens: sessions and one-time invites share the format.
function issue(purpose: string, user: string, ttlMs: number, now: number): string | null {
  const key = dataKey();
  if (!key) return null;
  const body = `${purpose}.${user}.${now + ttlMs}`;
  return `${body}.${sign(body, key)}`;
}

function verify(purpose: string, token: string | undefined, now: number): string | null {
  const key = dataKey();
  if (!key || !token) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [p, user, expires, signature] = parts;
  if (p !== purpose || !/^[a-z0-9-]{2,24}$/.test(user) || !/^\d+$/.test(expires) || !/^[0-9a-f]{64}$/.test(signature)) return null;
  if (Number(expires) < now) return null;
  return safeEqualHex(signature, sign(`${p}.${user}.${expires}`, key)) ? user : null;
}

export function createSessionToken(user: string, now = Date.now()): string | null {
  return issue("s2", user, SESSION_MAX_AGE_S * 1000, now);
}

export function readSession(token: string | undefined, now = Date.now()): Viewer | null {
  const id = verify("s2", token, now);
  return id ? { id, owner: id === OWNER_ID } : null;
}

export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function createInviteToken(user: string, now = Date.now()): string | null {
  return issue("inv", user, INVITE_TTL_MS, now);
}

export function readInvite(token: string | undefined, now = Date.now()): string | null {
  return verify("inv", token, now);
}

// The OAuth "state" for linking Strava: proves the callback belongs to the player who started it.
const STRAVA_STATE_TTL_MS = 15 * 60 * 1000;

export function createStravaState(user: string, now = Date.now()): string | null {
  return issue("sv", user, STRAVA_STATE_TTL_MS, now);
}

export function readStravaState(token: string | undefined, now = Date.now()): string | null {
  return verify("sv", token, now);
}

export function loadHealthData(): HealthData {
  const key = dataKey();
  if (!key) throw new Error("PERSONAL_DATA_KEY is not configured");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(encrypted.iv, "base64"));
  decipher.setAuthTag(Buffer.from(encrypted.tag, "base64"));
  const plain = Buffer.concat([decipher.update(Buffer.from(encrypted.data, "base64")), decipher.final()]);
  return JSON.parse(plain.toString("utf8")) as HealthData;
}
