// Server-only storage for /personal accounts and synced game progress, kept in a PRIVATE
// Vercel Blob store (needs BLOB_READ_WRITE_TOKEN). Without the token everything still works,
// but progress lives only on each phone and invites are disabled.
import "server-only";
import { del, get, list, put } from "@vercel/blob";

const MAX_LISTED = 100; // a handful of family and friends, never more

const MAX_JSON_BYTES = 256_000;

export function storeReady(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export async function readJson<T>(pathname: string): Promise<T | null> {
  if (!storeReady()) return null;
  const res = await get(pathname, { access: "private", useCache: false });
  if (!res || !res.stream) return null;
  const text = await new Response(res.stream).text();
  if (text.length > MAX_JSON_BYTES) throw new Error(`stored blob too large: ${pathname}`);
  return JSON.parse(text) as T;
}

export async function deleteBlob(pathname: string): Promise<void> {
  if (!storeReady()) return;
  await del(pathname);
}

/** Pathnames stored under a prefix (empty when the store is not configured). */
export async function listPaths(prefix: string): Promise<string[]> {
  if (!storeReady()) return [];
  const { blobs } = await list({ prefix, limit: MAX_LISTED });
  return blobs.map((b) => b.pathname);
}

/** Writes JSON. With `create: true` the write fails if the blob already exists (no overwrite). */
export async function writeJson(pathname: string, value: unknown, { create = false } = {}): Promise<void> {
  if (!storeReady()) throw new Error("store not configured");
  await put(pathname, JSON.stringify(value), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: !create,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
}
