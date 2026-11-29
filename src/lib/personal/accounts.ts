// Server-only: guest accounts (anyone André invites) and per-person synced progress.
// André's own login stays the PERSONAL_PASS_SHA256 env hash; guests choose their own
// password from an invite link, stored as a salted scrypt hash in the private Blob store.
import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { mergeSaved, parseState, type Saved } from "@/components/personal/sync";
import { listPaths, readJson, writeJson } from "./store";

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const KEY_LEN = 32;
export const MIN_PASSWORD = 6;

export type Account = { id: string; name: string; salt: string; hash: string; createdAt: number };

// Local dev writes to its own folder so tests never touch real accounts or progress.
export const ROOT = process.env.NODE_ENV === "production" ? "personal" : "personal-dev";
const accountPath = (id: string) => `${ROOT}/accounts/${id}.json`;
const statePath = (id: string) => `${ROOT}/state/${id}.json`;

export async function findAccount(id: string): Promise<Account | null> {
  return readJson<Account>(accountPath(id));
}

/** Every invited person who created an account (André is not stored here). */
export async function listAccounts(): Promise<{ id: string; name: string }[]> {
  const paths = await listPaths(`${ROOT}/accounts/`);
  const ids = paths.map((p) => p.slice(`${ROOT}/accounts/`.length).replace(/\.json$/, "")).filter((id) => /^[a-z0-9-]{2,24}$/.test(id));
  const accounts = await Promise.all(ids.map((id) => findAccount(id)));
  return accounts.filter((a): a is Account => a !== null).map((a) => ({ id: a.id, name: a.name }));
}

/** Creates the account; throws if it already exists (an invite only works once). */
export async function createAccount(id: string, name: string, password: string): Promise<void> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, KEY_LEN);
  const account: Account = { id, name, salt: salt.toString("hex"), hash: hash.toString("hex"), createdAt: Date.now() };
  await writeJson(accountPath(id), account, { create: true });
}

export async function checkAccountPassword(id: string, password: string): Promise<boolean> {
  const account = await findAccount(id);
  if (!account) return false;
  const hash = await scryptAsync(password, Buffer.from(account.salt, "hex"), KEY_LEN);
  const stored = Buffer.from(account.hash, "hex");
  return stored.length === hash.length && timingSafeEqual(stored, hash);
}

export async function loadSaved(id: string): Promise<Saved | null> {
  const raw = await readJson<{ state: unknown; updatedAt: unknown }>(statePath(id));
  const state = raw ? parseState(raw.state) : null;
  return state && typeof raw?.updatedAt === "number" ? { state, updatedAt: raw.updatedAt } : null;
}

/** Merges the phone's copy into the stored one and returns what every phone should now hold. */
export async function syncSaved(id: string, incoming: Saved): Promise<Saved> {
  const stored = await loadSaved(id);
  const merged = stored ? mergeSaved(stored, incoming) : incoming;
  await writeJson(statePath(id), merged);
  return merged;
}
