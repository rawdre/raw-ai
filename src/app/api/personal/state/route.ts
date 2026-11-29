import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, readSession } from "@/lib/personal/server";
import { loadSaved, syncSaved } from "@/lib/personal/accounts";
import { storeReady } from "@/lib/personal/store";
import { parseState } from "@/components/personal/sync";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 200_000;

async function viewer() {
  const store = await cookies();
  return readSession(store.get(SESSION_COOKIE)?.value);
}

// GET → this person's synced progress (null when nothing is stored yet).
export async function GET() {
  const who = await viewer();
  if (!who) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  if (!storeReady()) return NextResponse.json({ ok: false, error: "no_store" }, { status: 503 });
  try {
    return NextResponse.json({ ok: true, saved: await loadSaved(who.id) });
  } catch (err) {
    console.error("[personal] state load failed", err);
    return NextResponse.json({ ok: false, error: "load_failed" }, { status: 500 });
  }
}

// PUT { state, updatedAt } → merged progress that this phone should keep.
export async function PUT(req: Request) {
  const who = await viewer();
  if (!who) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  if (!storeReady()) return NextResponse.json({ ok: false, error: "no_store" }, { status: 503 });

  const text = await req.text();
  if (text.length > MAX_BODY_BYTES) return NextResponse.json({ ok: false, error: "too_large" }, { status: 413 });
  let body: { state?: unknown; updatedAt?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });
  }
  const state = parseState(body.state);
  const updatedAt = typeof body.updatedAt === "number" && Number.isFinite(body.updatedAt) ? Math.min(body.updatedAt, Date.now()) : null;
  if (!state || updatedAt === null) return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });

  try {
    return NextResponse.json({ ok: true, saved: await syncSaved(who.id, { state, updatedAt }) });
  } catch (err) {
    console.error("[personal] state save failed", err);
    return NextResponse.json({ ok: false, error: "save_failed" }, { status: 500 });
  }
}
