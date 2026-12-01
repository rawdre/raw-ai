import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, readSession } from "@/lib/personal/server";
import { storeReady } from "@/lib/personal/store";
import { cancelRequest, readAvatarStatus, savePhoto } from "@/lib/personal/avatars";
import { MAX_PHOTO_BYTES, MAX_REQUESTS, checkUpload } from "@/lib/personal/avatarRules";

export const runtime = "nodejs";

async function viewer() {
  const store = await cookies();
  return readSession(store.get(SESSION_COOKIE)?.value);
}

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

// GET → this player's avatar studio status.
export async function GET() {
  const who = await viewer();
  if (!who) return fail("unauthorized", 401);
  if (!storeReady()) return fail("no_store", 503);
  try {
    return NextResponse.json({ ok: true, status: await readAvatarStatus(who.id), maxRequests: MAX_REQUESTS });
  } catch (err) {
    console.error("[personal] avatar status failed", err);
    return fail("load_failed", 500);
  }
}

// POST <raw image bytes> → stores the photo privately and queues it for the studio.
export async function POST(req: Request) {
  const who = await viewer();
  if (!who) return fail("unauthorized", 401);
  if (!storeReady()) return fail("no_store", 503);
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_PHOTO_BYTES) return fail("too_large", 413);
  try {
    const bytes = new Uint8Array(await req.arrayBuffer());
    const status = await readAvatarStatus(who.id);
    const check = checkUpload(status, bytes);
    if (!check.ok) return fail(check.error, check.error === "too_large" ? 413 : 400);
    return NextResponse.json({ ok: true, status: await savePhoto(who.id, bytes, check.type, status) });
  } catch (err) {
    console.error("[personal] avatar upload failed", err);
    return fail("save_failed", 500);
  }
}

// DELETE → withdraws a waiting request and deletes the photo.
export async function DELETE() {
  const who = await viewer();
  if (!who) return fail("unauthorized", 401);
  if (!storeReady()) return fail("no_store", 503);
  try {
    const status = await readAvatarStatus(who.id);
    if (status.state !== "pending") return fail("nothing_pending", 400);
    return NextResponse.json({ ok: true, status: await cancelRequest(who.id, status) });
  } catch (err) {
    console.error("[personal] avatar cancel failed", err);
    return fail("cancel_failed", 500);
  }
}
