// The 15-minute daily calisthenics challenge: four weekly challenges that make one 28-day run.
// Pure data + rules. Progress lives in GameState.cali (date → week number done that day).
import type { GameState } from "./game";

export type MoveId =
  | "marcha"
  | "bracos"
  | "quadril"
  | "gato-vaca"
  | "crianca"
  | "flexao-parede"
  | "sentar-levantar"
  | "ponte"
  | "perdigueiro"
  | "inseto-morto"
  | "flexao-inclinada"
  | "agachamento"
  | "afundo"
  | "prancha-joelhos"
  | "flexao-joelhos"
  | "superman"
  | "prancha"
  | "flexao"
  | "prancha-lateral"
  | "escalador";

export type Move = {
  id: MoveId;
  name: string;
  /** What the move trains, one short line. */
  target: string;
  /** Form cues, in order, shown and spoken during the move. */
  cues: string[];
  /** The fallback when the move is too hard today. */
  easier: string;
};

export type StepKind = "warm" | "work" | "rest" | "cool";
export type Step = { kind: StepKind; move: MoveId; seconds: number; round?: number; note?: string };

export type Week = {
  n: 1 | 2 | 3 | 4;
  title: string;
  boss: string;
  blurb: string;
  main: MoveId[];
  /** Extra cue per move for this week (tempo, pause, reps). */
  notes?: Partial<Record<MoveId, string>>;
  /** Weeks with planks and floor push-ups wait for the doctor's OK, like the rest of intense effort. */
  needsClearance: boolean;
};

export const WARMUP_SECONDS = 60;
export const WORK_SECONDS = 40;
export const REST_SECONDS = 20;
export const COOL_SECONDS = 60;
export const ROUNDS = 2;
export const DAYS_PER_WEEK = 7;
/** Sessions in a week needed to unlock the next one. */
export const UNLOCK_AFTER = 5;
export const XP_PER_SESSION = 60;
export const XP_PER_WEEK_CLEARED = 250;

const WARMUP: MoveId[] = ["marcha", "bracos", "quadril"];
const COOLDOWN: MoveId[] = ["gato-vaca", "crianca"];

export const MOVES: Record<MoveId, Move> = {
  marcha: {
    id: "marcha",
    name: "Marcha no lugar",
    target: "Aquece o corpo e sobe o pulso devagar",
    cues: ["Joelho até a altura do quadril", "Braços balançando junto", "Respire pelo nariz, solte pela boca"],
    easier: "Marche mais baixo, segurando numa cadeira se precisar.",
  },
  bracos: {
    id: "bracos",
    name: "Círculos de braço",
    target: "Solta ombros e peito",
    cues: ["Braços esticados na linha do ombro", "Círculos pequenos que vão crescendo", "Na metade, inverta o sentido"],
    easier: "Faça um braço de cada vez.",
  },
  quadril: {
    id: "quadril",
    name: "Rotação de quadril",
    target: "Solta quadril e lombar",
    cues: ["Mãos na cintura, pés na largura do quadril", "Desenhe um círculo grande com o quadril", "Na metade, inverta o sentido"],
    easier: "Círculos menores.",
  },
  "gato-vaca": {
    id: "gato-vaca",
    name: "Gato-vaca",
    target: "Alonga a coluna inteira",
    cues: ["Quatro apoios: mãos sob ombros, joelhos sob quadril", "Puxe o ar e afunde a barriga, olhando à frente", "Solte o ar e arredonde as costas, queixo no peito"],
    easier: "Movimento menor, sem forçar a lombar.",
  },
  crianca: {
    id: "crianca",
    name: "Postura da criança",
    target: "Relaxa costas e ombros, baixa o pulso",
    cues: ["Sente nos calcanhares, braços esticados à frente", "Testa perto do chão", "Respiração lenta: 4 segundos entra, 6 sai"],
    easier: "Joelhos mais abertos ou uma almofada sob o quadril.",
  },
  "flexao-parede": {
    id: "flexao-parede",
    name: "Flexão na parede",
    target: "Peito, ombros e tríceps",
    cues: ["Mãos na parede na altura do peito", "Corpo reto da cabeça ao calcanhar", "Desce em 2 segundos, empurra soltando o ar"],
    easier: "Fique mais perto da parede.",
  },
  "sentar-levantar": {
    id: "sentar-levantar",
    name: "Sentar e levantar",
    target: "Pernas e glúteos",
    cues: ["Cadeira firme atrás de você", "Braços à frente, peito aberto", "Encoste de leve e suba empurrando o chão"],
    easier: "Use as mãos nas coxas para subir.",
  },
  ponte: {
    id: "ponte",
    name: "Ponte de glúteo",
    target: "Glúteos e posterior da coxa, protege a lombar",
    cues: ["Deitado, joelhos dobrados, pés no chão", "Aperte o glúteo e suba o quadril soltando o ar", "Desce devagar, sem encostar de vez"],
    easier: "Suba só até a metade.",
  },
  perdigueiro: {
    id: "perdigueiro",
    name: "Perdigueiro",
    target: "Abdômen profundo e equilíbrio",
    cues: ["Quatro apoios, costas retas", "Estique braço direito e perna esquerda juntos", "Volte e troque o lado"],
    easier: "Estique só a perna, mãos no chão.",
  },
  "inseto-morto": {
    id: "inseto-morto",
    name: "Inseto morto",
    target: "Abdômen sem forçar o pescoço",
    cues: ["Deitado, braços para o teto, joelhos a 90°", "Lombar colada no chão", "Estique braço e perna opostos, volte, troque"],
    easier: "Mexa só as pernas, braços parados.",
  },
  "flexao-inclinada": {
    id: "flexao-inclinada",
    name: "Flexão inclinada",
    target: "Peito, ombros e tríceps",
    cues: ["Mãos num banco ou mesa firme", "Corpo em prancha, abdômen firme", "Peito desce até perto da borda, sobe soltando o ar"],
    easier: "Use uma superfície mais alta.",
  },
  agachamento: {
    id: "agachamento",
    name: "Agachamento livre",
    target: "Pernas e glúteos",
    cues: ["Pés na largura dos ombros", "Quadril vai para trás como se fosse sentar", "Joelhos seguem a ponta dos pés, sobe soltando o ar"],
    easier: "Volte para o sentar e levantar da cadeira.",
  },
  afundo: {
    id: "afundo",
    name: "Afundo para trás",
    target: "Pernas, glúteos e equilíbrio",
    cues: ["Segure numa cadeira se precisar", "Dê um passo para trás e desça o joelho de trás", "Empurre com o pé da frente e volte; alterne"],
    easier: "Passo menor e desça só um pouco.",
  },
  "prancha-joelhos": {
    id: "prancha-joelhos",
    name: "Prancha nos joelhos",
    target: "Abdômen e ombros",
    cues: ["Antebraços no chão, cotovelos sob os ombros", "Joelhos apoiados, corpo reto até a cabeça", "Respire o tempo todo, nunca prenda o ar"],
    easier: "Segure 15 s, descanse 5 s, repita.",
  },
  "flexao-joelhos": {
    id: "flexao-joelhos",
    name: "Flexão nos joelhos",
    target: "Peito, ombros e tríceps",
    cues: ["Mãos um pouco mais abertas que os ombros", "Joelhos no chão, corpo reto até a cabeça", "Desce em 2 segundos, empurra soltando o ar"],
    easier: "Volte para a flexão inclinada.",
  },
  superman: {
    id: "superman",
    name: "Superman",
    target: "Lombar e costas",
    cues: ["Deitado de barriga para baixo, braços à frente", "Levante braços e pernas um pouco do chão", "Segure 2 segundos e desça; olhar para o chão"],
    easier: "Levante só os braços ou só as pernas.",
  },
  prancha: {
    id: "prancha",
    name: "Prancha",
    target: "Abdômen, ombros e glúteos",
    cues: ["Antebraços no chão, cotovelos sob os ombros", "Corpo reto, glúteo apertado", "Respire o tempo todo, nunca prenda o ar"],
    easier: "Apoie os joelhos quando a forma cair.",
  },
  flexao: {
    id: "flexao",
    name: "Flexão",
    target: "Peito, ombros, tríceps e abdômen",
    cues: ["Mãos um pouco mais abertas que os ombros", "Corpo em prancha da cabeça ao calcanhar", "Desce em 2 segundos, empurra soltando o ar"],
    easier: "Termine a série com flexão nos joelhos.",
  },
  "prancha-lateral": {
    id: "prancha-lateral",
    name: "Prancha lateral",
    target: "Abdômen lateral e quadril",
    cues: ["Antebraço sob o ombro, joelhos dobrados e apoiados", "Suba o quadril até alinhar o corpo", "20 s de cada lado, respirando"],
    easier: "Quadril mais baixo e menos tempo.",
  },
  escalador: {
    id: "escalador",
    name: "Escalador lento",
    target: "Abdômen e condicionamento",
    cues: ["Mãos no chão sob os ombros, corpo em prancha", "Traga um joelho ao peito e volte", "Ritmo lento e controlado, alterne as pernas"],
    easier: "Mãos num banco firme.",
  },
};

export const WEEKS: Week[] = [
  {
    n: 1,
    title: "Despertar",
    boss: "O Sofá",
    blurb: "Movimentos de base, sem impacto. A meta é aparecer todo dia e aprender a forma.",
    main: ["flexao-parede", "sentar-levantar", "ponte", "perdigueiro", "inseto-morto"],
    needsClearance: false,
  },
  {
    n: 2,
    title: "Base",
    boss: "A Preguiça",
    blurb: "Sai da parede e da cadeira. Mais amplitude, mesmo tempo.",
    main: ["flexao-inclinada", "agachamento", "afundo", "ponte", "prancha-joelhos"],
    notes: { ponte: "Segure 2 s no alto." },
    needsClearance: false,
  },
  {
    n: 3,
    title: "Força",
    boss: "A Gravidade",
    blurb: "Flexão no chão e prancha completa. Só com liberação médica.",
    main: ["flexao-joelhos", "agachamento", "afundo", "superman", "prancha"],
    notes: { agachamento: "Desce em 3 s." },
    needsClearance: true,
  },
  {
    n: 4,
    title: "Chefão",
    boss: "O Velho Eu",
    blurb: "A semana final do desafio de 28 dias. Tire a foto do depois no domingo.",
    main: ["flexao", "agachamento", "afundo", "prancha-lateral", "escalador"],
    notes: { agachamento: "Pausa de 2 s embaixo." },
    needsClearance: true,
  },
];

/** The full 15-minute session for a week: 3 min warm-up, 2 rounds of 5 × (40 s + 20 s), 2 min cool-down. */
export function buildSession(week: Week): Step[] {
  const warm: Step[] = WARMUP.map((move) => ({ kind: "warm", move, seconds: WARMUP_SECONDS }));
  const rounds: Step[] = Array.from({ length: ROUNDS }, (_, r) =>
    week.main.flatMap((move): Step[] => [
      { kind: "work", move, seconds: WORK_SECONDS, round: r + 1, note: week.notes?.[move] },
      { kind: "rest", move, seconds: REST_SECONDS, round: r + 1 },
    ]),
  ).flat();
  const cool: Step[] = COOLDOWN.map((move) => ({ kind: "cool", move, seconds: COOL_SECONDS }));
  return [...warm, ...rounds, ...cool];
}

export function sessionSeconds(steps: Step[]): number {
  return steps.reduce((sum, s) => sum + s.seconds, 0);
}

/** Every move a week's session shows, in order of first appearance. */
export function weekMoves(week: Week): MoveId[] {
  return [...new Set(buildSession(week).map((s) => s.move))];
}

export function sessionsInWeek(state: GameState, n: number): number {
  return Object.values(state.cali).filter((w) => w === n).length;
}

export type WeekStatus = { done: number; cleared: boolean; unlocked: boolean; lockReason: string | null };

export function weekStatus(week: Week, state: GameState): WeekStatus {
  const done = Math.min(DAYS_PER_WEEK, sessionsInWeek(state, week.n));
  const cleared = done >= DAYS_PER_WEEK;
  if (week.n === 1) return { done, cleared, unlocked: true, lockReason: null };
  const prevDone = sessionsInWeek(state, week.n - 1);
  if (prevDone < UNLOCK_AFTER) {
    return { done, cleared, unlocked: false, lockReason: `Faça ${UNLOCK_AFTER} treinos da semana ${week.n - 1} (${Math.min(prevDone, UNLOCK_AFTER)}/${UNLOCK_AFTER})` };
  }
  if (week.needsClearance && !state.cleared) {
    return { done, cleared, unlocked: false, lockReason: "Precisa da liberação do médico (aba Missões)" };
  }
  return { done, cleared, unlocked: true, lockReason: null };
}

/** The week to train today: the first unlocked week not yet cleared, else the last unlocked one. */
export function currentWeek(state: GameState): Week {
  const unlocked = WEEKS.filter((w) => weekStatus(w, state).unlocked);
  return unlocked.find((w) => !weekStatus(w, state).cleared) ?? unlocked[unlocked.length - 1];
}

export function caliXp(state: GameState): number {
  const sessions = Object.keys(state.cali).length * XP_PER_SESSION;
  const weeks = WEEKS.filter((w) => sessionsInWeek(state, w.n) >= DAYS_PER_WEEK).length * XP_PER_WEEK_CLEARED;
  return sessions + weeks;
}

/** Days in a row with a calisthenics session, ending today (or yesterday, so it survives until midnight). */
export function caliStreak(state: GameState, days: string[]): number {
  const recentFirst = [...days].reverse();
  const startAt = state.cali[recentFirst[0]] ? 0 : 1;
  let count = 0;
  for (let i = startAt; i < recentFirst.length && state.cali[recentFirst[i]]; i++) count++;
  return count;
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export const moveVideo = (id: MoveId) => `/personal/cali/${id}.mp4`;
export const movePoster = (id: MoveId) => `/personal/cali/${id}.webp`;
