// André's recorded coaching lines for the workout player. The MP3s are his cloned voice, so they
// live in the PRIVATE Blob store and are only served to signed-in players (/api/personal/voice).
// `text` is what the clip says, and the fallback the phone speaks if a clip can't load.
import type { MoveId, Step } from "./calisthenics";
import { CHAPTERS, storyClipId, storyNarration } from "./story";

export type Line = { id: string; text: string };

export const MOVE_LINES: Record<MoveId, Line> = {
  marcha: { id: "move-marcha", text: "Marcha no lugar!" },
  bracos: { id: "move-bracos", text: "Círculos de braço!" },
  quadril: { id: "move-quadril", text: "Rotação de quadril!" },
  "gato-vaca": { id: "move-gato-vaca", text: "Gato-vaca. Bem devagar." },
  crianca: { id: "move-crianca", text: "Postura da criança. Relaxa tudo." },
  "flexao-parede": { id: "move-flexao-parede", text: "Flexão na parede!" },
  "sentar-levantar": { id: "move-sentar-levantar", text: "Sentar e levantar!" },
  ponte: { id: "move-ponte", text: "Ponte de glúteo!" },
  perdigueiro: { id: "move-perdigueiro", text: "Perdigueiro!" },
  "inseto-morto": { id: "move-inseto-morto", text: "Inseto morto!" },
  "flexao-inclinada": { id: "move-flexao-inclinada", text: "Flexão inclinada!" },
  agachamento: { id: "move-agachamento", text: "Agachamento!" },
  afundo: { id: "move-afundo", text: "Afundo para trás!" },
  "prancha-joelhos": { id: "move-prancha-joelhos", text: "Prancha nos joelhos!" },
  "flexao-joelhos": { id: "move-flexao-joelhos", text: "Flexão nos joelhos!" },
  superman: { id: "move-superman", text: "Superman!" },
  prancha: { id: "move-prancha", text: "Prancha!" },
  flexao: { id: "move-flexao", text: "Flexão!" },
  "prancha-lateral": { id: "move-prancha-lateral", text: "Prancha lateral!" },
  escalador: { id: "move-escalador", text: "Escalador!" },
};

/** Said when a rest starts; the next move's name clip follows right after. */
export const REST_LINES: Line[] = [
  { id: "rest-1", text: "Boa! Respira. O próximo é..." },
  { id: "rest-2", text: "Isso! Solta o ar. Agora vem..." },
  { id: "rest-3", text: "Mandou bem. Descansa vinte segundos. Prepara pra..." },
];

/** Halfway through a work interval: the push that keeps people going. */
export const PUSH_LINES: Line[] = [
  { id: "push-1", text: "Metade já foi. Não para agora!" },
  { id: "push-2", text: "Isso! Firme! Tô contigo." },
  { id: "push-3", text: "Respira e continua. Você aguenta." },
  { id: "push-4", text: "Esse é o momento que muda tudo. Vai!" },
  { id: "push-5", text: "Forma bonita! Segue assim." },
  { id: "push-6", text: "Só mais um pouquinho. Bora!" },
  { id: "push-7", text: "Quem chegou até aqui não desiste. Vai!" },
  { id: "push-8", text: "Ninguém faz isso por você. Continua!" },
  { id: "push-9", text: "Tá vendo? Você é mais forte do que pensa." },
  { id: "push-10", text: "Últimos segundos. Tudo o que tem!" },
];

export const EVENT_LINES = {
  intro: [
    { id: "intro-1", text: "Bora! São só quinze minutos. Eu tô contigo até o fim." },
    { id: "intro-2", text: "Missão do dia. Coloca o celular num lugar que dá pra ver e vamos." },
    { id: "intro-3", text: "Hoje é mais um dia na conta. Respira fundo. Vai!" },
  ],
  round2: [{ id: "round2", text: "Segundo round! Mesmos exercícios, só que agora você já sabe o caminho." }],
  last: [{ id: "last", text: "Último exercício! Tudo o que sobrou, deixa aqui." }],
  cool: [{ id: "cool", text: "Acabou a parte pesada. Agora alonga e respira devagar." }],
  done: [
    { id: "done-1", text: "Missão cumprida! Tô orgulhoso de você. Amanhã tem mais." },
    { id: "done-2", text: "Acabou! Quinze minutos que ninguém tira de você." },
    { id: "done-3", text: "É isso! Mais um dia vencido. Confere o placar!" },
  ],
  extra: [{ id: "done-extra", text: "Treino extra feito! Hoje você foi além." }],
} satisfies Record<string, Line[]>;

/** One narrated clip per story chapter (the cutscene after each workout). */
export const STORY_LINES: Line[] = CHAPTERS.map((c) => ({ id: storyClipId(c.day), text: storyNarration(c) }));

export const ALL_LINES: Line[] = [
  ...Object.values(MOVE_LINES),
  ...REST_LINES,
  ...PUSH_LINES,
  ...Object.values(EVENT_LINES).flat(),
  ...STORY_LINES,
];

export const VOICE_IDS = new Set(ALL_LINES.map((l) => l.id));
export const voiceUrl = (id: string) => `/api/personal/voice/${id}`;

/** Deterministic pick so a session's lines vary day to day but not on every re-render. */
export function pickLine(lines: Line[], seed: number): Line {
  return lines[Math.abs(seed) % lines.length];
}

/** What the coach says when step `index` starts. */
export function cueLines(steps: Step[], index: number, seed: number): Line[] {
  const step = steps[index];
  if (!step) return [];
  if (step.kind === "rest") {
    const upcoming = steps[index + 1];
    return upcoming ? [pickLine(REST_LINES, seed + index), MOVE_LINES[upcoming.move]] : [pickLine(REST_LINES, seed + index)];
  }
  const move = MOVE_LINES[step.move];
  if (step.kind === "cool") return steps[index - 1]?.kind !== "cool" ? [EVENT_LINES.cool[0], move] : [move];
  if (step.kind !== "work") return [move];
  const laterWork = steps.slice(index + 1).some((s) => s.kind === "work");
  if (!laterWork) return [EVENT_LINES.last[0], move];
  const firstOfRound2 = step.round === 2 && !steps.slice(0, index).some((s) => s.kind === "work" && s.round === 2);
  return firstOfRound2 ? [EVENT_LINES.round2[0], move] : [move];
}

/** Halfway push on every other work interval (every one would be too much talking). */
export function pushLine(steps: Step[], index: number, seed: number): Line | null {
  const step = steps[index];
  if (step?.kind !== "work") return null;
  const ordinal = steps.slice(0, index).filter((s) => s.kind === "work").length;
  return ordinal % 2 === 1 ? pickLine(PUSH_LINES, seed + ordinal) : null;
}

/** Every clip a session can play, to fetch them all when the workout opens. */
export function sessionClipIds(steps: Step[]): string[] {
  const moves = [...new Set(steps.map((s) => MOVE_LINES[s.move].id))];
  const events = Object.values(EVENT_LINES).flat().map((l) => l.id);
  return [...moves, ...REST_LINES.map((l) => l.id), ...PUSH_LINES.map((l) => l.id), ...events];
}
