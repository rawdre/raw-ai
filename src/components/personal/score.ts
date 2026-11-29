// Shared scoring for everyone in the game: the same points for André and every invited person,
// so the scoreboard is fair. Pure rules, used by the phone (own score) and the server (board).
import { dateKey, lastDays, type GameState, type LogEntry } from "./game";

export type GoalId = "peso" | "forca" | "disposicao" | "saude";
export type MealId = "cafe" | "almoco" | "jantar";
export type MealPlan = "all" | "lunch" | "none";

/** What each person told the game on their first visit. Drives their daily missions. */
export type Profile = { goal: GoalId; walkMin: number; meals: MealPlan; at: number };

export const GOALS: { id: GoalId; label: string; blurb: string }[] = [
  { id: "peso", label: "Perder peso", blurb: "Mais movimento todo dia e comida de verdade." },
  { id: "forca", label: "Ganhar força", blurb: "O treino de 15 minutos não pode falhar." },
  { id: "disposicao", label: "Mais disposição", blurb: "Corpo acordado: treino curto e caminhada." },
  { id: "saude", label: "Cuidar da saúde", blurb: "Constância acima de intensidade." },
];
export const WALK_OPTIONS = [15, 20, 30, 45] as const;
export const MEALS: { id: MealId; label: string }[] = [
  { id: "cafe", label: "Café da manhã" },
  { id: "almoco", label: "Almoço" },
  { id: "jantar", label: "Jantar" },
];

export const POINTS = {
  cali: 30, // one calisthenics session a day
  movePerMin: 1, // walking, cycling: any logged movement
  moveDayCap: 90, // a 3-hour ride does not bury everyone else
  meal: 5, // per meal photo
  combo: 10, // every mission of the day done
} as const;

export const DEFAULT_PROFILE: Profile = { goal: "saude", walkMin: 20, meals: "all", at: 0 };
const MEAL_IDS = new Set<string>(MEALS.map((m) => m.id));
const GOAL_IDS = new Set<string>(GOALS.map((g) => g.id));
const MAX_WALK_MIN = 180;

export function parseProfile(raw: unknown): Profile | null {
  if (typeof raw !== "object" || raw === null) return null;
  const p = raw as Record<string, unknown>;
  const walkMin = typeof p.walkMin === "number" && Number.isInteger(p.walkMin) && p.walkMin >= 5 && p.walkMin <= MAX_WALK_MIN ? p.walkMin : null;
  if (typeof p.goal !== "string" || !GOAL_IDS.has(p.goal) || walkMin === null) return null;
  if (p.meals !== "all" && p.meals !== "lunch" && p.meals !== "none") return null;
  return { goal: p.goal as GoalId, walkMin, meals: p.meals, at: typeof p.at === "number" ? p.at : 0 };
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

/** Minutes of movement (walk, bike…) logged on a day, from the phone and from Strava. */
export function moveMinutes(log: LogEntry[], day: string): number {
  return log.filter((e) => e.date === day).reduce((sum, e) => sum + e.minutes, 0);
}

export type DayMissions = {
  cali: boolean;
  move: { minutes: number; goal: number; done: boolean };
  meals: { id: MealId; done: boolean }[];
  allDone: boolean;
};

export function dayMissions(state: GameState, day: string): DayMissions {
  const profile = state.profile ?? DEFAULT_PROFILE;
  const minutes = moveMinutes(state.log, day);
  const ate = new Set(state.meals[day] ?? []);
  const meals = requiredMeals(profile.meals).map((id) => ({ id, done: ate.has(id) }));
  const cali = Boolean(state.cali[day]);
  const moveDone = minutes >= profile.walkMin;
  return { cali, move: { minutes, goal: profile.walkMin, done: moveDone }, meals, allDone: cali && moveDone && meals.every((m) => m.done) };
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
