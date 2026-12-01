import { NextResponse } from "next/server";
import { OWNER_ID, SESSION_COOKIE, cookieBase, SESSION_MAX_AGE_S, checkPassword, createSessionToken, isConfigured, userId } from "@/lib/personal/server";
import { checkAccountPassword } from "@/lib/personal/accounts";
import { readJson, storeReady, writeJson } from "@/lib/personal/store";
import { ROOT } from "@/lib/personal/accounts";
import { afterFailure, clientKey, isLocked, parseAttempts, type Attempts } from "@/lib/personal/loginGuard";

export const runtime = "nodejs";

const FAIL_DELAY_MS = 700; // slows down online guessing
const MAX_FIELD_LENGTH = 200;

async function passwordMatches(id: string, password: string): Promise<boolean> {
  if (id === OWNER_ID) return checkPassword(password);
  if (!storeReady()) return false;
  try {
    return await checkAccountPassword(id, password);
  } catch (err) {
    console.error("[personal] account lookup failed", err);
    return false;
  }
}

const attemptsPath = (key: string) => `${ROOT}/security/login/${key}.json`;

async function readAttempts(key: string): Promise<Attempts | null> {
  if (!storeReady()) return null;
  try {
    return parseAttempts(await readJson<unknown>(attemptsPath(key)));
  } catch (err) {
    console.error("[personal] lockout read failed", err);
    return null;
  }
}

async function recordFailure(key: string, prev: Attempts | null): Promise<void> {
  if (!storeReady()) return;
  try {
    await writeJson(attemptsPath(key), afterFailure(prev, Date.now()));
  } catch (err) {
    console.error("[personal] lockout write failed", err);
  }
}

// POST { name, password } → sets the signed, httpOnly session cookie for that person.
export async function POST(req: Request) {
  if (!isConfigured()) {
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }
  let name = "";
  let password = "";
  try {
    const body = await req.json();
    name = typeof body?.name === "string" ? body.name.slice(0, MAX_FIELD_LENGTH) : "";
    password = typeof body?.password === "string" ? body.password : "";
  } catch {
    return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });
  }

  // Too many wrong passwords from this network: refuse without even checking.
  const key = clientKey(req.headers);
  const attempts = await readAttempts(key);
  if (isLocked(attempts, Date.now())) {
    return NextResponse.json({ ok: false, error: "locked" }, { status: 429 });
  }

  // Older saved logins only sent a password: that was always André.
  const id = name ? userId(name) : OWNER_ID;
  const ok = id && password && password.length <= MAX_FIELD_LENGTH && (await passwordMatches(id, password));
  const token = ok && id ? createSessionToken(id) : null;
  if (!token) {
    await recordFailure(key, attempts);
    await new Promise((resolve) => setTimeout(resolve, FAIL_DELAY_MS));
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, { ...cookieBase, maxAge: SESSION_MAX_AGE_S });
  return res;
}

// DELETE → sign out on this device.
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { ...cookieBase, maxAge: 0 });
  return res;
}
