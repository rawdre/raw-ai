// Server-only Strava sync for /personal. André's own link is the STRAVA_REFRESH_TOKEN env var;
// every other player links their own Strava (OAuth) and their refresh token is kept in the
// private Blob store. Activities are read on each page load and never stored: Strava stays the
// source of truth, so new walks and rides simply appear.
import "server-only";
import type { Activity, StravaFeed, SyncedActivity } from "./types";

const AUTHORIZE_URL = "https://www.strava.com/oauth/authorize";
const TOKEN_URL = "https://www.strava.com/oauth/token";
const ACTIVITIES_URL = "https://www.strava.com/api/v3/athlete/activities";
const REQUEST_TIMEOUT_MS = 4000;
const PAGE_SIZE = 200; // Strava's maximum
const MAX_PAGES = 5;
const TOKEN_SAFETY_MARGIN_S = 120;
const MAX_LABEL_LENGTH = 80;
const DEFAULT_SINCE = "2026-11-20"; // a week before the dashboard went live
export const STRAVA_SCOPE = "read,activity:read_all"; // read-only, includes private activities

// Strava sport_type → dashboard activity id. Anything unlisted counts as the fallback activity.
const SPORT_TO_ACTIVITY: Record<string, string> = {
  Walk: "walk",
  Hike: "walk",
  Run: "walk",
  TrailRun: "walk",
  WeightTraining: "gym",
  Crossfit: "gym",
  Workout: "gym",
  HighIntensityIntervalTraining: "gym",
  Ride: "bike",
  VirtualRide: "bike",
  EBikeRide: "bike",
  GravelRide: "bike",
  MountainBikeRide: "mtb",
  EMountainBikeRide: "mtb",
};
const FALLBACK_ACTIVITY = "walk";
/** Guests have no dossier: these are the movement ids their missions understand. */
export const GUEST_ACTIVITY_IDS = ["walk", "bike", "mtb", "gym", "fight"];

type App = { clientId: string; clientSecret: string };
type AccessToken = { value: string; expiresAt: number };

// Access tokens per refresh token, so a warm server does not refresh on every page load.
const cachedTokens = new Map<string, AccessToken>();

function app(): App | null {
  const clientId = (process.env.STRAVA_CLIENT_ID || "").trim();
  const clientSecret = (process.env.STRAVA_CLIENT_SECRET || "").trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

export function stravaAppReady(): boolean {
  return app() !== null;
}

function ownerRefreshToken(): string | null {
  return (process.env.STRAVA_REFRESH_TOKEN || "").trim() || null;
}

function sinceEpochSeconds(): number {
  const raw = (process.env.STRAVA_SINCE || "").trim();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : DEFAULT_SINCE;
  return Math.floor(new Date(`${day}T00:00:00Z`).getTime() / 1000);
}

/** The Strava page that asks the player to allow access, coming back to our callback. */
export function authorizeUrl(redirectUri: string, state: string): string | null {
  const a = app();
  if (!a) return null;
  const url = new URL(AUTHORIZE_URL);
  url.searchParams.set("client_id", a.clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("approval_prompt", "auto");
  url.searchParams.set("scope", STRAVA_SCOPE);
  url.searchParams.set("state", state);
  return url.toString();
}

export type StravaLink = { refreshToken: string; athleteId: number; name: string };

/** Trades the one-time code from the callback for a long-lived refresh token. */
export async function exchangeCode(code: string): Promise<StravaLink> {
  const a = app();
  if (!a) throw new Error("Strava app not configured");
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: a.clientId, client_secret: a.clientSecret, code, grant_type: "authorization_code" }),
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    // 403 here is how Strava says the app is at its connected-athlete limit.
    const err = new Error(`Strava code exchange failed: HTTP ${res.status}`);
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }
  const b = (body ?? {}) as { refresh_token?: unknown; access_token?: unknown; expires_at?: unknown; athlete?: { id?: unknown; firstname?: unknown } };
  if (typeof b.refresh_token !== "string" || typeof b.athlete?.id !== "number") throw new Error("Strava token response malformed");
  if (typeof b.access_token === "string" && typeof b.expires_at === "number") cachedTokens.set(b.refresh_token, { value: b.access_token, expiresAt: b.expires_at });
  const name = typeof b.athlete.firstname === "string" ? b.athlete.firstname.slice(0, 40) : "";
  return { refreshToken: b.refresh_token, athleteId: b.athlete.id, name };
}

/** Returns an access token plus the refresh token to keep (Strava may rotate it). */
async function accessToken(a: App, refreshToken: string): Promise<{ token: string; refreshToken: string }> {
  const nowS = Date.now() / 1000;
  const cached = cachedTokens.get(refreshToken);
  if (cached && cached.expiresAt - TOKEN_SAFETY_MARGIN_S > nowS) return { token: cached.value, refreshToken };

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: a.clientId, client_secret: a.clientSecret, refresh_token: refreshToken, grant_type: "refresh_token" }),
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Strava token refresh failed: HTTP ${res.status}`);
  const body: unknown = await res.json();
  const token = (body as { access_token?: unknown }).access_token;
  const expiresAt = (body as { expires_at?: unknown }).expires_at;
  const rotated = (body as { refresh_token?: unknown }).refresh_token;
  if (typeof token !== "string" || typeof expiresAt !== "number") throw new Error("Strava token response malformed");
  const keep = typeof rotated === "string" && rotated ? rotated : refreshToken;
  cachedTokens.set(keep, { value: token, expiresAt });
  return { token, refreshToken: keep };
}

/** Validates one raw Strava activity; returns null for anything that is not a usable workout. */
function toSynced(raw: unknown, knownIds: Set<string>): SyncedActivity | null {
  if (!raw || typeof raw !== "object") return null;
  const a = raw as Record<string, unknown>;
  const { id, moving_time: movingTime, start_date_local: startLocal, distance, name } = a;
  if (typeof id !== "number" || typeof movingTime !== "number" || typeof startLocal !== "string") return null;
  if (!/^\d{4}-\d{2}-\d{2}/.test(startLocal)) return null;

  const minutes = Math.round(movingTime / 60);
  if (minutes < 1) return null;

  const sport = typeof a.sport_type === "string" ? a.sport_type : typeof a.type === "string" ? a.type : "";
  const mapped = SPORT_TO_ACTIVITY[sport] ?? FALLBACK_ACTIVITY;
  const km = typeof distance === "number" && distance > 0 ? Math.round(distance / 100) / 10 : null;

  return {
    id: `strava-${id}`,
    date: startLocal.slice(0, 10), // start_date_local is already the athlete's wall-clock time
    activity: knownIds.has(mapped) ? mapped : FALLBACK_ACTIVITY,
    minutes,
    km,
    label: (typeof name === "string" && name.trim() ? name.trim() : sport || "Strava").slice(0, MAX_LABEL_LENGTH),
  };
}

async function fetchActivities(token: string, knownIds: Set<string>): Promise<SyncedActivity[]> {
  const after = sinceEpochSeconds();
  const all: SyncedActivity[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await fetch(`${ACTIVITIES_URL}?after=${after}&per_page=${PAGE_SIZE}&page=${page}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Strava activities failed: HTTP ${res.status}`);
    const rows: unknown = await res.json();
    if (!Array.isArray(rows)) throw new Error("Strava activities response malformed");
    all.push(...rows.map((r) => toSynced(r, knownIds)).filter((r): r is SyncedActivity => r !== null));
    if (rows.length < PAGE_SIZE) break;
  }
  return all.sort((x, y) => x.date.localeCompare(y.date));
}

/**
 * One athlete's activities. Never throws: a Strava outage must not take a dashboard down.
 * `rotatedTo` is set when Strava issued a new refresh token that the caller must save.
 */
export async function loadFeedFor(refreshToken: string | null, knownIds: string[]): Promise<StravaFeed & { rotatedTo?: string }> {
  const a = app();
  if (!a || !refreshToken) return { status: "off", activities: [] };
  try {
    const { token, refreshToken: keep } = await accessToken(a, refreshToken);
    const activities = await fetchActivities(token, new Set(knownIds));
    return keep !== refreshToken ? { status: "ok", activities, rotatedTo: keep } : { status: "ok", activities };
  } catch (err) {
    cachedTokens.delete(refreshToken);
    console.error("[personal/strava]", err instanceof Error ? err.message : err);
    return { status: "error", activities: [] };
  }
}

/** André's feed (his link lives in the env, set up once with scripts/strava-connect.mjs). */
export async function loadStravaFeed(activities: Activity[]): Promise<StravaFeed> {
  // Gym/fight are game sports, not dossier activities: keep them instead of folding them into walks.
  const { status, activities: rows } = await loadFeedFor(ownerRefreshToken(), [...activities.map((a) => a.id), "gym", "fight"]);
  return { status, activities: rows };
}
