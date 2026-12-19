import TRAILS_JSON from "./book1/data/trails.json";

export type Trail = {
  n: number;
  name: string;
  chapter: string;
  scene: string;
  difficulty: string;
  distance: string;
  km: number | null;
  climb: number | null;
  lat: number | null;
  lon: number | null;
  where: string;
  water: string;
  rating: string;
};

export const TRAILS: Trail[] = TRAILS_JSON as Trail[];

/** 1 = beginner … 3.5 = advanced+, from the book's first difficulty word. */
export function level(difficulty: string): number {
  const m = difficulty.match(/(Beginner|Intermediate|Advanced|Expert)(\+?)/i);
  if (!m) return 2;
  const base = { beginner: 1, intermediate: 2, advanced: 3, expert: 3.5 }[m[1].toLowerCase() as "beginner"];
  return base + (m[2] ? 0.5 : 0);
}

export type Band = "beginner" | "intermediate" | "advanced";
export function band(difficulty: string): Band {
  const l = level(difficulty);
  return l < 2 ? "beginner" : l < 3 ? "intermediate" : "advanced";
}

export type QuizAnswers = {
  /** 1 never ridden … 4 racing */
  experience: 1 | 2 | 3 | 4;
  /** longest comfortable ride, km */
  range: 10 | 25 | 50 | 100;
  water: boolean;
  north: boolean;
};

const WATER_TRAILS = new Set([9, 10]); // Três Riachos (creek crossings), Olaria (waterfall ride)

/** Best-matching trail for a reader. Lower score wins; ties go to the lower trail number. */
export function recommendTrail(a: QuizAnswers, trails: Trail[] = TRAILS): Trail {
  const target = { 1: 1, 2: 1.5, 3: 2.5, 4: 3 }[a.experience];
  const scored = trails.map((t) => {
    let s = Math.abs(level(t.difficulty) - target) * 4;
    if (t.km != null && t.km > a.range) s += 3 + (t.km - a.range) / 10;
    if (a.water && WATER_TRAILS.has(t.n)) s -= 2;
    if (a.north && t.lat != null && t.lat > -15.7) s -= 1;
    return { t, s };
  });
  scored.sort((x, y) => x.s - y.s || x.t.n - y.t.n);
  return scored[0].t;
}
