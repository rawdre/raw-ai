// Server-only: each player's own Strava link (refresh token) in the private Blob store.
// André's link stays in the env (STRAVA_REFRESH_TOKEN); everyone else links from the game.
import "server-only";
import type { StravaFeed } from "./types";
import { ROOT } from "./accounts";
import { deleteBlob, readJson, writeJson } from "./store";
import { OWNER_ID, loadHealthData } from "./server";
import { GUEST_ACTIVITY_IDS, loadFeedFor, loadStravaFeed, type StravaLink } from "./strava";

type StoredLink = StravaLink & { connectedAt: number };

const linkPath = (id: string) => `${ROOT}/strava/${id}.json`;

export async function getLink(id: string): Promise<StoredLink | null> {
  return readJson<StoredLink>(linkPath(id));
}

export async function saveLink(id: string, link: StravaLink): Promise<void> {
  await writeJson(linkPath(id), { ...link, connectedAt: Date.now() } satisfies StoredLink);
}

export async function removeLink(id: string): Promise<void> {
  await deleteBlob(linkPath(id));
}

/** What the game shows about a player's Strava: linked or not, and whose account. */
export type StravaStatus = { linked: boolean; name: string | null; owner: boolean };

export async function stravaStatus(id: string): Promise<StravaStatus> {
  if (id === OWNER_ID) return { linked: Boolean((process.env.STRAVA_REFRESH_TOKEN || "").trim()), name: null, owner: true };
  const link = await getLink(id).catch(() => null);
  return { linked: Boolean(link), name: link?.name || null, owner: false };
}

/** Any player's synced walks and rides (never throws). */
export async function loadPlayerFeed(id: string): Promise<StravaFeed> {
  if (id === OWNER_ID) return loadStravaFeed(loadHealthData().game.activities);
  try {
    const link = await getLink(id);
    if (!link) return { status: "off", activities: [] };
    const feed = await loadFeedFor(link.refreshToken, GUEST_ACTIVITY_IDS);
    if (feed.rotatedTo) await saveLink(id, { ...link, refreshToken: feed.rotatedTo });
    return { status: feed.status, activities: feed.activities };
  } catch (err) {
    console.error("[personal/strava] player feed failed", id, err);
    return { status: "error", activities: [] };
  }
}
