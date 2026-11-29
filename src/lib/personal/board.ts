// Server-only scoreboard: everyone's points and today's missions, computed from their synced
// progress plus their Strava walks and rides. Only numbers and mission ticks leave this file,
// never health data, raw progress or Strava details.
import "server-only";
import { EMPTY_STATE, withSynced, type GameState, type LogEntry } from "@/components/personal/game";
import { scoreOf, type Score } from "@/components/personal/score";
import { listAccounts, loadSaved } from "./accounts";
import { OWNER_ID } from "./server";
import { loadPlayerFeed } from "./stravaLinks";

export const OWNER_NAME = "André";

export type BoardRow = { id: string; name: string; me: boolean; score: Score };

async function row(id: string, name: string, viewerId: string, now: Date): Promise<BoardRow> {
  const [saved, feed] = await Promise.all([loadSaved(id), loadPlayerFeed(id)]);
  const synced: LogEntry[] = feed.activities.map((a) => ({ ...a, source: "strava" }));
  const state: GameState = withSynced(saved?.state ?? EMPTY_STATE, synced);
  return { id, name, me: id === viewerId, score: scoreOf(state, now) };
}

/** All players, best week first. `now` must be the viewer's own calendar day (see the route). */
export async function loadBoard(viewerId: string, now: Date): Promise<BoardRow[]> {
  const guests = await listAccounts();
  const rows = await Promise.all([row(OWNER_ID, OWNER_NAME, viewerId, now), ...guests.map((g) => row(g.id, g.name, viewerId, now))]);
  return rows.sort((a, b) => b.score.week - a.score.week || b.score.total - a.score.total);
}
