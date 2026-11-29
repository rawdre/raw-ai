// Pure helpers shared by the browser and the server to keep one person's progress in step
// across phones. Whole-state last-write-wins, except finished workouts, which are never lost.
import { EMPTY_STATE, type GameState } from "./game";

export type Saved = { state: GameState; updatedAt: number };

const MAX_LOG = 2000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Validates untrusted JSON into a GameState (unknown keys dropped), or null. */
export function parseState(raw: unknown): GameState | null {
  if (!isRecord(raw) || raw.v !== 1) return null;
  const cali: Record<string, number> = {};
  if (isRecord(raw.cali)) {
    for (const [day, week] of Object.entries(raw.cali)) {
      if (DATE.test(day) && typeof week === "number" && Number.isInteger(week) && week >= 1 && week <= 4) cali[day] = week;
    }
  }
  const log = Array.isArray(raw.log) ? (raw.log.slice(0, MAX_LOG) as GameState["log"]) : [];
  return {
    ...EMPTY_STATE,
    log: log.filter((e) => isRecord(e) && typeof e.id === "string" && typeof e.date === "string" && e.source !== "strava"),
    habits: isRecord(raw.habits) ? (raw.habits as GameState["habits"]) : {},
    story: Array.isArray(raw.story) ? raw.story.filter((s): s is string => typeof s === "string") : [],
    cleared: raw.cleared === true,
    labs: isRecord(raw.labs) ? (raw.labs as GameState["labs"]) : {},
    bp: Array.isArray(raw.bp) ? (raw.bp as GameState["bp"]) : [],
    weightTarget: typeof raw.weightTarget === "number" ? raw.weightTarget : null,
    cali,
  };
}

/** Newer save wins; workouts from both sides are kept (a day trained on any phone counts). */
export function mergeSaved(a: Saved, b: Saved): Saved {
  const [newer, older] = a.updatedAt >= b.updatedAt ? [a, b] : [b, a];
  return {
    updatedAt: newer.updatedAt,
    state: { ...newer.state, cali: { ...older.state.cali, ...newer.state.cali } },
  };
}
