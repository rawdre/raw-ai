// Shared scoring for everyone in the game: the same points for André and every invited person,
// so the scoreboard is fair. Pure rules, used by the phone (own score) and the server (board).
// Each player picks their own daily missions (calistenia, walk, bike, fight, gym) with a target
// in minutes or kilometers. EVERYTHING logged scores, chosen mission or not; the missions only
// decide the daily bonus. Same points for every sport, so nobody is punished for preferring a
// bike to a mat.
import { dateKey, lastDays, type GameState, type LogEntry } from "./game";

export type GoalId = "peso" | "forca" | "disposicao" | "saude";
export type MealId = "cafe" | "almoco" | "jantar";
export type MealPlan = "all" | "lunch" | "none";
export type SportId = "walk" | "bike" | "fight" | "gym";
export type MissionKind = "cali" | SportId;
export type Unit = "min" | "km";

/** One daily mission a player chose: "bike 20 km", "gym 60 min", "cali" (the 15-min session). */
export type Mission = { kind: MissionKind; unit: Unit; target: number };

/** What each person told the game on their first visit. Drives their daily missions. */
export type Profile = { goal: GoalId; missions: Mission[]; meals: MealPlan; at: number };

export const GOALS: { id: GoalId; label: string; blurb: string }[] = [
  { id: "peso", label: "Perder peso", blurb: "Mais movimento todo dia e comida de verdade." },
  { id: "forca", label: "Ganhar força", blurb: "Treino que não falha." },
  { id: "disposicao", label: "Mais disposição", blurb: "Corpo acordado todo dia." },
  { id: "saude", label: "Cuidar da saúde", blurb: "Constância acima de intensidade." },
];

export type SportInfo = { label: string; verb: string; units: Unit[]; min: number[]; km: number[]; hint: string };

export const SPORTS: Record<SportId, SportInfo> = {
  walk: { label: "Caminhada", verb: "caminhar", units: ["min", "km"], min: [20, 30, 45, 60], km: [3, 5, 8, 10], hint: "Corrida também conta aqui." },
  bike: { label: "Pedal", verb: "pedalar", units: ["min", "km"], min: [30, 45, 60, 90], km: [10, 20, 30, 50], hint: "Ciclovia, road ou MTB." },
  fight: { label: "Luta", verb: "lutar", units: ["min"], min: [30, 45, 60, 90], km: [], hint: "Boxe, jiu-jitsu, muay thai, judô…" },
  gym: { label: "Academia", verb: "treinar", units: ["min"], min: [30, 45, 60, 90], km: [], hint: "Musculação, funcional, crossfit." },
};
export const SPORT_IDS = Object.keys(SPORTS) as SportId[];
export const CALI_LABEL = "Calistenia · 15 min";
export const MAX_MISSIONS = 5; // pick any or all: everything logged scores anyway

export const MEALS: { id: MealId; label: string }[] = [
  { id: "cafe", label: "Café da manhã" },
  { id: "almoco", label: "Almoço" },
  { id: "jantar", label: "Jantar" },
];

export const POINTS = {
  cali: 30, // one calisthenics session a day
  movePerMin: 1, // any sport, same rate: walk, bike, fight, gym
  moveDayCap: 360, // 6 hours a day: only stops typos ("3000 min"), every real session counts
  meal: 5, // per meal photo
  combo: 10, // every mission of the day done
} as const;

export const DEFAULT_PROFILE: Profile = {
  goal: "saude",
  missions: [
    { kind: "cali", unit: "min", target: 15 },
    { kind: "walk", unit: "min", target: 20 },
  ],
  meals: "all",
  at: 0,
};

/** Which sport a logged or Strava activity counts for. André's dossier ids map here too. */
const ACTIVITY_TO_SPORT: Record<string, SportId> = {
  walk: "walk",
  run: "walk",
  bike: "bike",
  road: "bike",
  mtb: "bike",
  fight: "fight",
  gym: "gym",
};
export function sportOf(activity: string): SportId | null {
  return ACTIVITY_TO_SPORT[activity] ?? null;
}

const MEAL_IDS = new Set<string>(MEALS.map((m) => m.id));
const GOAL_IDS = new Set<string>(GOALS.map((g) => g.id));
const MAX_MIN = 300;
const MAX_KM = 300;

function parseMission(raw: unknown): Mission | null {
  if (typeof raw !== "object" || raw === null) return null;
  const m = raw as Record<string, unknown>;
  if (m.kind === "cali") return { kind: "cali", unit: "min", target: 15 };
  if (typeof m.kind !== "string" || !(m.kind in SPORTS)) return null;
  const sport = SPORTS[m.kind as SportId];
  if ((m.unit !== "min" && m.unit !== "km") || !sport.units.includes(m.unit)) return null;
  const max = m.unit === "km" ? MAX_KM : MAX_MIN;
  if (typeof m.target !== "number" || !Number.isFinite(m.target) || m.target <= 0 || m.target > max) return null;
  return { kind: m.kind as SportId, unit: m.unit, target: m.target };
}

export function parseProfile(raw: unknown): Profile | null {
  if (typeof raw !== "object" || raw === null) return null;
  const p = raw as Record<string, unknown>;
  if (typeof p.goal !== "string" || !GOAL_IDS.has(p.goal)) return null;
  if (p.meals !== "all" && p.meals !== "lunch" && p.meals !== "none") return null;
  let missions: Mission[];
  if (Array.isArray(p.missions)) {
    const parsed = p.missions.map(parseMission).filter((m): m is Mission => m !== null);
    const seen = new Set<string>();
    missions = parsed.filter((m) => !seen.has(m.kind) && seen.add(m.kind)).slice(0, MAX_MISSIONS);
  } else if (typeof p.walkMin === "number" && p.walkMin > 0 && p.walkMin <= MAX_MIN) {
    // First version of the goals form: the training session plus a daily walk.
    missions = [
      { kind: "cali", unit: "min", target: 15 },
      { kind: "walk", unit: "min", target: p.walkMin },
    ];
  } else {
    return null;
  }
  if (missions.length === 0) return null;
  return { goal: p.goal as GoalId, missions, meals: p.meals, at: typeof p.at === "number" ? p.at : 0 };
}

export function parseMeals(raw: unknown): Record<string, MealId[]> {
  const out: Record<string, MealId[]> = {};
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return out;
  for (const [day, ids] of Object.entries(raw)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(ids)) continue;
    const valid = [...new Set(ids.filter((id): id is MealId => typeof id === "string" && MEAL_IDS.has(id)))];
    if (valid.length > 0) out[day] = valid;
  }
  return out;
}

export function requiredMeals(plan: MealPlan): MealId[] {
  if (plan === "none") return [];
  return plan === "lunch" ? ["almoco"] : ["cafe", "almoco", "jantar"];
}

/** Minutes of any movement logged on a day, from the phone and from Strava. */
export function moveMinutes(log: LogEntry[], day: string): number {
  return log.filter((e) => e.date === day && sportOf(e.activity) !== null).reduce((sum, e) => sum + e.minutes, 0);
}

/** Minutes and kilometers of one sport on a day. */
export function sportTotals(log: LogEntry[], day: string, sport: SportId): { minutes: number; km: number } {
  const rows = log.filter((e) => e.date === day && sportOf(e.activity) === sport);
  const km = rows.reduce((sum, e) => sum + (e.km ?? 0), 0);
  return { minutes: rows.reduce((sum, e) => sum + e.minutes, 0), km: Math.round(km * 10) / 10 };
}

export type MissionStatus = { mission: Mission; done: boolean; progress: number };

export type DayMissions = {
  missions: MissionStatus[];
  meals: { id: MealId; done: boolean }[];
  allDone: boolean;
};

export function missionStatus(state: GameState, day: string, mission: Mission): MissionStatus {
  if (mission.kind === "cali") {
    const done = Boolean(state.cali[day]);
    return { mission, done, progress: done ? 1 : 0 };
  }
  const totals = sportTotals(state.log, day, mission.kind);
  const progress = mission.unit === "km" ? totals.km : totals.minutes;
  return { mission, done: progress >= mission.target, progress };
}

export function dayMissions(state: GameState, day: string): DayMissions {
  const profile = state.profile ?? DEFAULT_PROFILE;
  const missions = profile.missions.map((m) => missionStatus(state, day, m));
  const ate = new Set(state.meals[day] ?? []);
  const meals = requiredMeals(profile.meals).map((id) => ({ id, done: ate.has(id) }));
  return { missions, meals, allDone: missions.every((m) => m.done) && meals.every((m) => m.done) };
}

export function dayPoints(state: GameState, day: string): number {
  const cali = state.cali[day] ? POINTS.cali : 0;
  const move = Math.min(POINTS.moveDayCap, moveMinutes(state.log, day) * POINTS.movePerMin);
  const meals = (state.meals[day]?.length ?? 0) * POINTS.meal;
  const combo = dayMissions(state, day).allDone ? POINTS.combo : 0;
  return cali + move + meals + combo;
}

/** Monday → today, so "this week" resets every Monday for everyone at once. */
export function weekDays(today: Date = new Date()): string[] {
  const sinceMonday = (today.getDay() + 6) % 7;
  return lastDays(sinceMonday + 1, today);
}

function activeDays(state: GameState): string[] {
  const days = new Set([...Object.keys(state.cali), ...Object.keys(state.meals), ...state.log.map((e) => e.date)]);
  return [...days];
}

export type Score = { today: number; week: number; total: number; streak: number; missions: DayMissions };

export function scoreOf(state: GameState, now: Date = new Date()): Score {
  const today = dateKey(now);
  const sum = (days: string[]) => days.reduce((s, d) => s + dayPoints(state, d), 0);
  const recentFirst = lastDays(366, now).reverse();
  const active = (d: string) => dayPoints(state, d) > 0;
  const startAt = active(recentFirst[0]) ? 0 : 1; // the streak survives until midnight
  let streak = 0;
  for (let i = startAt; i < recentFirst.length && active(recentFirst[i]); i++) streak++;
  return { today: dayPoints(state, today), week: sum(weekDays(now)), total: sum(activeDays(state)), streak, missions: dayMissions(state, today) };
}

/**
 * Days on which every chosen mission was done: each one unlocks the next story chapter.
 * Days are judged by the player's current missions (changing missions re-judges old days).
 */
export function completedDays(state: GameState): number {
  return activeDays(state).filter((d) => dayMissions(state, d).allDone).length;
}

/** "Pedal · 20 km", "Academia · 60 min", "Calistenia · 15 min". */
export function missionLabel(m: Mission): string {
  if (m.kind === "cali") return CALI_LABEL;
  return `${SPORTS[m.kind].label} · ${m.target} ${m.unit}`;
}
