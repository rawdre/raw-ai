// Server-only scoreboard: everyone's points and today's missions, computed from their synced
// progress. Only numbers and mission ticks leave this file, never health data or raw progress.
import "server-only";
import { EMPTY_STATE, withSynced, type LogEntry } from "@/components/personal/game";
import { scoreOf, type Score } from "@/components/personal/score";
import { listAccounts, loadSaved } from "./accounts";
import { OWNER_ID, loadHealthData } from "./server";
import { loadStravaFeed } from "./strava";

export const OWNER_NAME = "André";

export type BoardRow = { id: string; name: string; me: boolean; score: Score };

async function ownerRow(now: Date, viewerId: string): Promise<BoardRow> {
  const saved = await loadSaved(OWNER_ID);
  const base = saved?.state;
  const strava = await loadStravaFeed(loadHealthData().game.activities);
  const synced: LogEntry[] = strava.activities.map((a) => ({ ...a, source: "strava" }));
  const state = base ? withSynced(base, synced) : null;
  return { id: OWNER_ID, name: OWNER_NAME, me: viewerId === OWNER_ID, score: state ? scoreOf(state, now) : emptyScore(now) };
}

function emptyScore(now: Date): Score {
  return scoreOf(EMPTY_STATE, now);
}

/** All players, best week first. `now` must be the viewer's own calendar day (see the route). */
export async function loadBoard(viewerId: string, now: Date): Promise<BoardRow[]> {
  const guests = await listAccounts();
  const guestRows = await Promise.all(
    guests.map(async (g): Promise<BoardRow> => {
      const saved = await loadSaved(g.id);
      return { id: g.id, name: g.name, me: g.id === viewerId, score: saved ? scoreOf(saved.state, now) : emptyScore(now) };
    }),
  );
  const rows = [await ownerRow(now, viewerId), ...guestRows];
  return rows.sort((a, b) => b.score.week - a.score.week || b.score.total - a.score.total);
}
