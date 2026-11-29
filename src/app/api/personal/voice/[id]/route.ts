import { cookies } from "next/headers";
import { get } from "@vercel/blob";
import { SESSION_COOKIE, readSession } from "@/lib/personal/server";
import { storeReady } from "@/lib/personal/store";
import { VOICE_IDS } from "@/components/personal/voice";

export const runtime = "nodejs";

const WEEK_S = 60 * 60 * 24 * 7;

// GET /api/personal/voice/<line id> → André's recorded clip, only for signed-in players.
// The clips are his cloned voice, so they stay out of /public and out of shared caches.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const store = await cookies();
  if (!readSession(store.get(SESSION_COOKIE)?.value)) return new Response("unauthorized", { status: 401 });
  const { id } = await ctx.params;
  if (!VOICE_IDS.has(id)) return new Response("not found", { status: 404 });
  if (!storeReady()) return new Response("unavailable", { status: 503 });
  try {
    const res = await get(`voice/andre/${id}.mp3`, { access: "private" });
    if (!res?.stream) return new Response("not found", { status: 404 });
    return new Response(res.stream, {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": `private, max-age=${WEEK_S}` },
    });
  } catch (err) {
    console.error("[personal] voice clip failed", id, err);
    return new Response("unavailable", { status: 503 });
  }
}
