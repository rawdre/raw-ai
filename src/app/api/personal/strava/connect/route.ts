import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, createStravaState, readSession } from "@/lib/personal/server";
import { authorizeUrl } from "@/lib/personal/strava";

export const runtime = "nodejs";

// GET → sends the signed-in player to Strava's "Authorize" page for their own account.
export async function GET(req: Request) {
  const store = await cookies();
  const who = readSession(store.get(SESSION_COOKIE)?.value);
  const back = new URL("/personal", req.url);
  if (!who) return NextResponse.redirect(back);
  const state = createStravaState(who.id);
  const url = state ? authorizeUrl(new URL("/api/personal/strava/callback", req.url).toString(), state) : null;
  if (!url) {
    back.searchParams.set("strava", "indisponivel");
    return NextResponse.redirect(back);
  }
  return NextResponse.redirect(url);
}
