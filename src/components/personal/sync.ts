// Pure helpers shared by the browser and the server to keep one person's progress in step
// across phones. Whole-state last-write-wins, except finished workouts, which are never lost.
import { EMPTY_STATE, type GameState } from "./game";
import { parseMeals, parseProfile } from "./score";

export type Saved = { state: GameState; updatedAt: number };

const MAX_LOG = 2000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const MAX_NOTES = 100;
const MAX_NOTE_LENGTH = 500;

function parseNotes(raw: unknown): Record<string, string> {
  if (!isRecord(raw)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw).slice(0, MAX_NOTES)) {
    if (/^[a-z0-9-]{1,24}:[a-z0-9-]{1,24}$/.test(k) && typeof v === "string") out[k] = v.slice(0, MAX_NOTE_LENGTH);
  }
  return out;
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
    meals: parseMeals(raw.meals),
    profile: parseProfile(raw.profile),
    notes: parseNotes(raw.notes),
  };
}

/** Meals photographed on either phone both count. */
function mergeMeals(a: GameState["meals"], b: GameState["meals"]): GameState["meals"] {
  const out: GameState["meals"] = { ...a };
  for (const [day, ids] of Object.entries(b)) out[day] = [...new Set([...(out[day] ?? []), ...ids])];
  return out;
}

/** Newer save wins; workouts and meal photos from both sides are kept (done on any phone counts). */
export function mergeSaved(a: Saved, b: Saved): Saved {
  const [newer, older] = a.updatedAt >= b.updatedAt ? [a, b] : [b, a];
  return {
    updatedAt: newer.updatedAt,
    state: {
      ...newer.state,
      cali: { ...older.state.cali, ...newer.state.cali },
      meals: mergeMeals(older.state.meals, newer.state.meals),
      profile: newer.state.profile ?? older.state.profile,
    },
  };
}
