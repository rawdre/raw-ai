// Uploads private family media to the PRIVATE Blob store. These files (André's cloned voice,
// illustrated family art) never go in this public repo.
// Usage:
//   node scripts/upload-voice.mjs <folder>            → voice/andre/<id>.mp3
//   node scripts/upload-voice.mjs <folder> story-art  → story/<name>.webp
//   node scripts/upload-voice.mjs <folder> doc        → docs/<id>.pdf (owner-only PDFs)
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { put } from "@vercel/blob";

const [folder, kind = "voice"] = process.argv.slice(2);
const KINDS = {
  voice: { prefix: "voice/andre/", pattern: /^[a-z0-9-]+\.mp3$/, type: "audio/mpeg" },
  "story-art": { prefix: "story/", pattern: /^semana-[1-4]\.webp$/, type: "image/webp" },
  doc: { prefix: "docs/", pattern: /^[a-z0-9-]{1,40}\.pdf$/, type: "application/pdf" },
};
const target = KINDS[kind];
if (!folder || !target) {
  console.error("usage: node scripts/upload-voice.mjs <folder> [voice|story-art|doc]");
  process.exit(1);
}

// Read the token from .env.local without printing it.
const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const token = env.match(/^BLOB_READ_WRITE_TOKEN="?([^"\r\n]+)"?/m)?.[1];
if (!token) {
  console.error("BLOB_READ_WRITE_TOKEN missing in .env.local");
  process.exit(1);
}

const files = readdirSync(folder).filter((f) => target.pattern.test(f));
let done = 0;
for (const file of files) {
  await put(`${target.prefix}${file}`, readFileSync(join(folder, file)), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: target.type,
    token,
  });
  done++;
}
console.log(`uploaded ${done}/${files.length} files to ${target.prefix}`);
