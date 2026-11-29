// Uploads André's cloned-voice workout clips to the PRIVATE Blob store (voice/andre/<id>.mp3).
// The clips never go in this public repo. Usage: node scripts/upload-voice.mjs <folder-with-mp3s>
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { put } from "@vercel/blob";

const folder = process.argv[2];
if (!folder) {
  console.error("usage: node scripts/upload-voice.mjs <folder>");
  process.exit(1);
}

// Read the token from .env.local without printing it.
const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const token = env.match(/^BLOB_READ_WRITE_TOKEN="?([^"\r\n]+)"?/m)?.[1];
if (!token) {
  console.error("BLOB_READ_WRITE_TOKEN missing in .env.local");
  process.exit(1);
}

const files = readdirSync(folder).filter((f) => /^[a-z0-9-]+\.mp3$/.test(f));
let done = 0;
for (const file of files) {
  await put(`voice/andre/${file}`, readFileSync(join(folder, file)), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "audio/mpeg",
    token,
  });
  done++;
}
console.log(`uploaded ${done}/${files.length} clips to voice/andre/`);
