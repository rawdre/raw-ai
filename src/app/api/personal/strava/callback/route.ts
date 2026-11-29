import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { OWNER_ID, SESSION_COOKIE, readSession, readStravaState } from "@/lib/personal/server";
import { exchangeCode } from "@/lib/personal/strava";
import { saveLink } from "@/lib/personal/stravaLinks";

export const runtime = "nodejs";

// GET ?code&state&scope (or ?error) ← Strava, after the player taps Authorize.
// Always lands back on /personal with ?strava=<result> so the game can say what happened.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const done = (result: string) => {
    const back = new URL("/personal", req.url);
    back.searchParams.set("strava", result);
    return NextResponse.redirect(back);
  };

  const store = await cookies();
  const who = readSession(store.get(SESSION_COOKIE)?.value);
  const stateUser = readStravaState(url.searchParams.get("state") ?? undefined);
  // The link must finish in the same signed-in session that started it.
  if (!who || !stateUser || stateUser !== who.id) return done("expirou");
  if (url.searchParams.get("error")) return done("negado");
  if (who.id === OWNER_ID) return done("ok"); // André's own link is already set up on the server

  const scope = url.searchParams.get("scope") ?? "";
  if (!scope.includes("activity:read")) return done("permissao");
  const code = url.searchParams.get("code");
  if (!code) return done("erro");

  try {
    const link = await exchangeCode(code);
    await saveLink(who.id, link);
    return done("ok");
  } catch (err) {
    const status = (err as { status?: number }).status;
    console.error("[personal/strava] link failed", who.id, err instanceof Error ? err.message : err);
    return done(status === 403 ? "limite" : "erro");
  }
}
