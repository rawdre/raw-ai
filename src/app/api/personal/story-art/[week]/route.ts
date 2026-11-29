import { cookies } from "next/headers";
import { get } from "@vercel/blob";
import { SESSION_COOKIE, readSession } from "@/lib/personal/server";
import { storeReady } from "@/lib/personal/store";

export const runtime = "nodejs";

const WEEK_S = 60 * 60 * 24 * 7;

// GET /api/personal/story-art/<1-4> → the week's illustrated family scene, signed-in players only.
// The art shows real family members (one of them a minor), so it never lives in /public.
export async function GET(_req: Request, ctx: { params: Promise<{ week: string }> }) {
  const store = await cookies();
  if (!readSession(store.get(SESSION_COOKIE)?.value)) return new Response("unauthorized", { status: 401 });
  const { week } = await ctx.params;
  if (!/^[1-4]$/.test(week)) return new Response("not found", { status: 404 });
  if (!storeReady()) return new Response("unavailable", { status: 503 });
  try {
    const res = await get(`story/semana-${week}.webp`, { access: "private" });
    if (!res?.stream) return new Response("not found", { status: 404 });
    return new Response(res.stream, { headers: { "Content-Type": "image/webp", "Cache-Control": `private, max-age=${WEEK_S}` } });
  } catch (err) {
    console.error("[personal] story art failed", week, err);
    return new Response("unavailable", { status: 503 });
  }
}
