// Shape of the decrypted private health dossier (see private/health-data.json).
export type Level = "ok" | "warn" | "bad";

export type Boss = {
  id: string;
  name: string;
  unit: string;
  start: number;
  current: number;
  target: number | null;
  dir: "up" | "down";
  targetLabel: string;
  tier: "urgent" | "main" | "side";
  how: string;
};

export type Activity = { id: string; name: string; xpPerMin: number; art: string; locked: boolean; tip: string };
export type Habit = { id: string; name: string; xp: number };
export type StoryMission = { id: string; name: string; when: string; xp: number; text: string };

/** A priority mission with its own checklist, shown at the top of Missões. */
export type Quest = {
  id: string;
  name: string;
  when: string;
  xp: number;
  goal: string;
  steps: { title: string; items: { id: string; text: string }[] }[];
  /** Reference info to have at hand (addresses, record numbers, phone numbers). */
  facts?: { title: string; lines: string[] }[];
  /** What to say at the desk, read straight from the phone. */
  script?: string;
  /** Short fields to fill in on the day (protocol number, what is missing…). */
  notes?: { id: string; label: string }[];
  /** Private PDFs to open from the card (served owner-only from the private Blob store). */
  docs?: { id: string; label: string }[];
  /** A money goal: the amount saved so far is typed into the "<quest>:juntado" note. */
  fund?: { target: number; deadline: string; currency: "BRL" | "USD" };
  /** The big boss of the season: drawn bigger, with its own badge. */
  boss?: boolean;
};
export type LabRow = [name: string, july: string, november: string, note: string, level: Level];

/** One activity pulled from Strava, already mapped onto a dashboard activity id. */
export type SyncedActivity = { id: string; date: string; activity: string; minutes: number; km: number | null; label: string };
/** "off" = not configured, "error" = Strava unreachable or the token was rejected. */
export type StravaFeed = { status: "off" | "ok" | "error"; activities: SyncedActivity[] };

/** One chapter of the dossier told as a season episode. */
export type SagaEpisode = { n: number; date: string; title: string; level: Level; text: string; stats: [string, string][]; loot: string | null };
export type Achievement = { name: string; done: boolean; text: string };
export type Saga = {
  title: string;
  intro: string;
  episodes: SagaEpisode[];
  next: { title: string; quests: string[] };
  achievements: Achievement[];
};

export type HealthData = {
  /** Optional so an older encrypted file without the story still renders. */
  saga?: Saga;
  meta: { name: string; alias: string; updated: string; period: string; age: string; disclaimer: string };
  emergency: string;
  priorities: { title: string; text: string; level: Level }[];
  favorable: string;
  patientNote: string;
  bosses: Boss[];
  game: {
    title: string;
    subtitle: string;
    lockNote: string;
    weeklyGoalMin: number;
    weeklyGoalNote: string;
    ranks: string[];
    activities: Activity[];
    habits: Habit[];
    story: StoryMission[];
    /** Optional so an older encrypted file without priority missions still renders. */
    quests?: Quest[];
    questions: string[];
    food: { go: string[]; stop: string[]; never: string[]; note: string };
  };
  timeline: [date: string, text: string][];
  body: { date: string; rows: [string, string][]; note: string };
  cardio: { title: string; text: string }[];
  homeBp: { summary: string; readings: [when: string, sys: number, dia: number][]; history: string; reading: string };
  meds: { note: string; rows: [string, string, string][]; extra: { title: string; text: string }; pending: string[]; review: string };
  supplements: { note: string; rows: [string, string][]; points: string[] };
  plan: { who: string; appointments: [string, string][]; apptNote: string };
  labs: { title: string; rows: LabRow[]; note: string }[];
};
