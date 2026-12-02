import { cookies } from "next/headers";
import { get } from "@vercel/blob";
import { SESSION_COOKIE, readSession } from "@/lib/personal/server";
import { storeReady } from "@/lib/personal/store";
import { DOC_ID } from "@/lib/personal/docs";

export const runtime = "nodejs";

// GET /api/personal/doc/<id> → one of André's private PDFs (legal handoffs, etc.), owner only.
// The files live in the PRIVATE Blob store under docs/, never in /public or the repo.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const store = await cookies();
  const viewer = readSession(store.get(SESSION_COOKIE)?.value);
  if (!viewer?.owner) return new Response("unauthorized", { status: 401 });
  const { id } = await ctx.params;
  if (!DOC_ID.test(id)) return new Response("not found", { status: 404 });
  if (!storeReady()) return new Response("unavailable", { status: 503 });
  try {
    const res = await get(`docs/${id}.pdf`, { access: "private", useCache: false });
    if (!res?.stream) return new Response("not found", { status: 404 });
    return new Response(res.stream, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${id}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    console.error("[personal] doc failed", id, err);
    return new Response("unavailable", { status: 503 });
  }
}
