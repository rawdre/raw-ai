// Avatar studio, run by André/Claude: players send a photo from /personal, the avatar is made in
// Higgsfield, then published here. Photos are deleted the moment the avatar is published.
// Usage (add --dev to work on the local "personal-dev" folder instead of production):
//   node scripts/avatar-studio.mjs list                     → every player waiting in the studio
//   node scripts/avatar-studio.mjs pull <id> [folder]       → downloads the photo (default: Desktop\Avatar-Studio)
//   node scripts/avatar-studio.mjs publish <id> <image>     → uploads the avatar, marks it ready, deletes the photo
//   node scripts/avatar-studio.mjs reject <id>              → deletes the photo and gives the request back
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { extname, join } from "node:path";
import { del, get, list, put } from "@vercel/blob";

const args = process.argv.slice(2).filter((a) => a !== "--dev");
const ROOT = process.argv.includes("--dev") ? "personal-dev" : "personal";
const [command, id, target] = args;

const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const token = env.match(/^BLOB_READ_WRITE_TOKEN="?([^"\r\n]+)"?/m)?.[1];
if (!token) fail("BLOB_READ_WRITE_TOKEN missing in .env.local");

const dir = (player) => `${ROOT}/avatars/${player}`;
const TYPES = { ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg" };

function fail(message) {
  console.error(message);
  process.exit(1);
}

function checkId(player) {
  if (!player || !/^[a-z0-9-]{2,24}$/.test(player)) fail("give a player id, e.g. diana");
}

async function readStatus(player) {
  const res = await get(`${dir(player)}/status.json`, { access: "private", useCache: false, token });
  if (!res?.stream) return null;
  return JSON.parse(await new Response(res.stream).text());
}

async function writeStatus(player, status) {
  await put(`${dir(player)}/status.json`, JSON.stringify(status), {
    access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", cacheControlMaxAge: 60, token,
  });
}

async function deletePhoto(player) {
  await del(`${dir(player)}/photo`, { token });
}

async function listPending() {
  const { blobs } = await list({ prefix: `${ROOT}/avatars/`, limit: 1000, token });
  const players = [...new Set(blobs.map((b) => b.pathname.split("/")[2]).filter(Boolean))];
  let waiting = 0;
  for (const player of players) {
    const status = await readStatus(player);
    if (status?.state !== "pending") continue;
    waiting++;
    console.log(`${player}  pending since ${new Date(status.requestedAt).toLocaleString("pt-BR")}  (request ${status.requests})`);
  }
  if (!waiting) console.log("nobody waiting in the studio");
}

async function pull(player, folder) {
  checkId(player);
  const res = await get(`${dir(player)}/photo`, { access: "private", useCache: false, token });
  if (!res?.stream) fail(`no photo waiting for ${player}`);
  const out = folder || join(homedir(), "Desktop", "Avatar-Studio");
  mkdirSync(out, { recursive: true });
  const ext = { "image/png": ".png", "image/webp": ".webp" }[res.blob.contentType] || ".jpg";
  const file = join(out, `${player}-foto${ext}`);
  writeFileSync(file, Buffer.from(await new Response(res.stream).arrayBuffer()));
  console.log(`saved ${file}`);
}

async function publish(player, image) {
  checkId(player);
  const type = TYPES[extname(image || "").toLowerCase()];
  if (!type) fail("give the finished avatar file (.png, .webp or .jpg)");
  const status = (await readStatus(player)) ?? { state: "none", requests: 0, requestedAt: null, version: 0 };
  await put(`${dir(player)}/avatar.webp`, readFileSync(image), { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: type, token });
  await writeStatus(player, { ...status, state: "ready", requestedAt: null, version: (status.version || 0) + 1 });
  await deletePhoto(player);
  console.log(`${player}: avatar published (version ${(status.version || 0) + 1}), photo deleted`);
}

async function reject(player) {
  checkId(player);
  const status = await readStatus(player);
  if (status?.state !== "pending") fail(`${player} has nothing waiting`);
  await deletePhoto(player);
  await writeStatus(player, { ...status, state: status.version > 0 ? "ready" : "none", requests: Math.max(0, status.requests - 1), requestedAt: null });
  console.log(`${player}: photo deleted, request given back`);
}

if (command === "list") await listPending();
else if (command === "pull") await pull(id, target);
else if (command === "publish") await publish(id, target);
else if (command === "reject") await reject(id);
else fail("usage: node scripts/avatar-studio.mjs list | pull <id> [folder] | publish <id> <image> | reject <id>  [--dev]");
