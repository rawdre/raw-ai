import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  OWNER_ID,
  SESSION_COOKIE,
  SESSION_MAX_AGE_S,
  cookieBase,
  createInviteToken,
  createSessionToken,
  readInvite,
  readSession,
  userId,
} from "@/lib/personal/server";
import { MIN_PASSWORD, createAccount, findAccount } from "@/lib/personal/accounts";
import { storeReady } from "@/lib/personal/store";

export const runtime = "nodejs";

const MAX_FIELD_LENGTH = 200;

async function readBody(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return typeof body === "object" && body !== null ? body : null;
  } catch {
    return null;
  }
}

const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });

// POST { name } (André only) → one-time invite link for that person, valid 7 days.
export async function POST(req: Request) {
  const store = await cookies();
  const who = readSession(store.get(SESSION_COOKIE)?.value);
  if (!who?.owner) return fail("forbidden", 403);
  if (!storeReady()) return fail("no_store", 503);

  const body = await readBody(req);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 40) : "";
  const id = userId(name);
  if (!id || id === OWNER_ID) return fail("bad_name", 400);
  if (await findAccount(id)) return fail("exists", 409);

  const token = createInviteToken(id);
  if (!token) return fail("not_configured", 503);
  const url = new URL("/personal", req.url);
  url.searchParams.set("convite", token);
  return NextResponse.json({ ok: true, url: url.toString(), id });
}

// PUT { token, name?, password } → creates the invited person's account and signs them in.
export async function PUT(req: Request) {
  if (!storeReady()) return fail("no_store", 503);
  const body = await readBody(req);
  const token = typeof body?.token === "string" ? body.token : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const rawName = typeof body?.name === "string" ? body.name.trim().slice(0, 40) : "";
  const id = readInvite(token);
  if (!id) return fail("invalid_invite", 400);
  if (password.length < MIN_PASSWORD || password.length > MAX_FIELD_LENGTH) return fail("weak_password", 400);
  const name = userId(rawName) === id ? rawName : id.charAt(0).toUpperCase() + id.slice(1);

  try {
    await createAccount(id, name, password);
  } catch (err) {
    // Most likely the account already exists: the invite was used before.
    console.error("[personal] invite accept failed", err);
    return fail("used_invite", 409);
  }
  const session = createSessionToken(id);
  if (!session) return fail("not_configured", 503);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, session, { ...cookieBase, maxAge: SESSION_MAX_AGE_S });
  return res;
}
