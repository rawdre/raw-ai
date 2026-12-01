import { cookies } from "next/headers";
import { SESSION_COOKIE, readSession } from "@/lib/personal/server";
import { storeReady } from "@/lib/personal/store";
import { avatarPath, photoPath, readPrivateImage } from "@/lib/personal/avatars";

export const runtime = "nodejs";

// GET /api/personal/avatar/avatar → the player's finished avatar.
// GET /api/personal/avatar/photo  → the photo they sent (only while it waits in the studio).
// Each player can only ever read their own files.
export async function GET(_req: Request, ctx: { params: Promise<{ kind: string }> }) {
  const store = await cookies();
  const who = readSession(store.get(SESSION_COOKIE)?.value);
  if (!who) return new Response("unauthorized", { status: 401 });
  const { kind } = await ctx.params;
  if (kind !== "avatar" && kind !== "photo") return new Response("not found", { status: 404 });
  if (!storeReady()) return new Response("unavailable", { status: 503 });
  try {
    const file = await readPrivateImage(kind === "avatar" ? avatarPath(who.id) : photoPath(who.id));
    if (!file) return new Response("not found", { status: 404 });
    // The avatar URL carries ?v=<version>, so it can be cached; the photo changes and is never cached.
    const cache = kind === "avatar" ? "private, max-age=604800" : "private, no-store";
    return new Response(file.stream, { headers: { "Content-Type": file.type, "Cache-Control": cache } });
  } catch (err) {
    console.error("[personal] avatar image failed", kind, err);
    return new Response("unavailable", { status: 503 });
  }
}
