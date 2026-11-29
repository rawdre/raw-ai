import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { OWNER_ID, SESSION_COOKIE, readSession } from "@/lib/personal/server";
import { removeLink } from "@/lib/personal/stravaLinks";

export const runtime = "nodejs";

// DELETE → the signed-in player unlinks their Strava (their activities stop counting automatically).
export async function DELETE() {
  const store = await cookies();
  const who = readSession(store.get(SESSION_COOKIE)?.value);
  if (!who) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  if (who.id === OWNER_ID) return NextResponse.json({ ok: false, error: "owner_env_link" }, { status: 400 });
  try {
    await removeLink(who.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[personal/strava] unlink failed", who.id, err);
    return NextResponse.json({ ok: false, error: "unlink_failed" }, { status: 500 });
  }
}
