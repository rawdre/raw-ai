// Lists /personal player accounts and saved progress in the private Blob store (names only).
// Usage: node scripts/list-accounts.mjs
import { readFileSync } from "node:fs";
import { list } from "@vercel/blob";

const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const token = env.match(/^BLOB_READ_WRITE_TOKEN="?([^"\r\n]+)"?/m)?.[1];
if (!token) {
  console.error("BLOB_READ_WRITE_TOKEN missing in .env.local");
  process.exit(1);
}

for (const prefix of ["personal/accounts/", "personal/state/"]) {
  const { blobs } = await list({ prefix, token });
  const rows = blobs.map((b) => `${b.pathname.slice(prefix.length)} (${b.uploadedAt.toISOString().slice(0, 16)})`);
  console.log(`${prefix}: ${rows.length ? rows.join(", ") : "(none)"}`);
}
