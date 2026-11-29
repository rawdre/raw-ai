import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, readSession } from "@/lib/personal/server";
import { storeReady } from "@/lib/personal/store";
import { loadBoard } from "@/lib/personal/board";

export const runtime = "nodejs";

const DAY_MS = 86_400_000;

/**
 * The server runs in UTC but "today" is the player's own day: the phone sends its date and we
 * accept it only within a day of the server's, so nobody can score a different week.
 */
function playerNow(raw: string | null): Date {
  const now = Date.now();
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return new Date(now);
  const noon = new Date(`${raw}T12:00:00Z`);
  return Math.abs(noon.getTime() - now) <= 1.5 * DAY_MS ? noon : new Date(now);
}

// GET ?today=YYYY-MM-DD → everyone's points and today's missions (signed-in players only).
export async function GET(req: Request) {
  const store = await cookies();
  const who = readSession(store.get(SESSION_COOKIE)?.value);
  if (!who) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  if (!storeReady()) return NextResponse.json({ ok: false, error: "no_store" }, { status: 503 });
  try {
    const today = new URL(req.url).searchParams.get("today");
    return NextResponse.json({ ok: true, rows: await loadBoard(who.id, playerNow(today)) });
  } catch (err) {
    console.error("[personal] board failed", err);
    return NextResponse.json({ ok: false, error: "board_failed" }, { status: 500 });
  }
}
