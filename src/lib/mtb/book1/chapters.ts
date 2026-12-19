import type { ChapterMeta, ChapterText, SceneArt } from "../types";
import { EN as EN_HAND } from "./en";
import ch2 from "./data/ch2.json";
import ch3 from "./data/ch3.json";
import ch4 from "./data/ch4.json";
import ch5 from "./data/ch5.json";
import ch6 from "./data/ch6.json";
import ch7 from "./data/ch7.json";
import ch8 from "./data/ch8.json";
import ch9 from "./data/ch9.json";
import ch10 from "./data/ch10.json";
import ch11 from "./data/ch11.json";
import ch12 from "./data/ch12.json";
import ch13 from "./data/ch13.json";
import ch14 from "./data/ch14.json";
import back from "./data/back.json";

type ChapterData = { text: ChapterText; art: SceneArt[] };
// Chapters 2–14 + back matter are generated from the manuscript by scripts/mtb-import.py.
const IMPORTED = { ch2, ch3, ch4, ch5, ch6, ch7, ch8, ch9, ch10, ch11, ch12, ch13, ch14, back } as unknown as Record<string, ChapterData>;

// Table of contents for Book 1, in all three languages. `ready` flips on as each
// chapter is built, so the reader (and André) can see progress in the menu.
export const BOOK1_CHAPTERS: ChapterMeta[] = [
  { id: "opening", label: "", title: { en: "Red Dirt & Big Skies", pt: "Terra Vermelha & Céu Imenso", es: "Tierra Roja y Cielos Inmensos" }, ready: true },
  { id: "ch1", part: "I", label: "1", title: { en: "Why Brasília Is an MTB Paradise", pt: "Por que Brasília é um paraíso do MTB", es: "Por qué Brasília es un paraíso del MTB" }, ready: true },
  { id: "ch2", part: "I", label: "2", title: { en: "Brasília Beyond Politics", pt: "Brasília além da política", es: "Brasília más allá de la política" }, ready: true },
  { id: "ch3", part: "II", label: "3", title: { en: "Choosing Your Bike", pt: "Escolhendo sua bike", es: "Cómo elegir tu bici" }, ready: true },
  { id: "ch4", part: "II", label: "4", title: { en: "Essential Gear", pt: "Equipamento essencial", es: "Equipo esencial" }, ready: true },
  { id: "ch5", part: "II", label: "5", title: { en: "Preparing for Your Ride", pt: "Preparando seu pedal", es: "Preparando tu salida" }, ready: true },
  { id: "ch6", part: "III", label: "6", title: { en: "Beginner Trails", pt: "Trilhas para iniciantes", es: "Senderos para principiantes" }, ready: true },
  { id: "ch7", part: "III", label: "7", title: { en: "Intermediate Trails", pt: "Trilhas intermediárias", es: "Senderos intermedios" }, ready: true },
  { id: "ch8", part: "III", label: "8", title: { en: "Advanced Trails", pt: "Trilhas avançadas", es: "Senderos avanzados" }, ready: true },
  { id: "ch9", part: "III", label: "9", title: { en: "FLONA & the National Park", pt: "FLONA e o Parque Nacional", es: "FLONA y el Parque Nacional" }, ready: true },
  { id: "ch10", part: "III", label: "10", title: { en: "Day Trips & Beyond", pt: "Bate-voltas e além", es: "Escapadas y más allá" }, ready: true },
  { id: "ch11", part: "IV", label: "11", title: { en: "The Community", pt: "A comunidade", es: "La comunidad" }, ready: true },
  { id: "ch12", part: "IV", label: "12", title: { en: "Events & Races", pt: "Eventos e provas", es: "Eventos y carreras" }, ready: true },
  { id: "ch13", part: "IV", label: "13", title: { en: "Bike Camp & Training", pt: "Bike Camp e treino", es: "Bike Camp y entrenamiento" }, ready: true },
  { id: "ch14", part: "V", label: "14", title: { en: "Taking It to the Next Level", pt: "Indo para o próximo nível", es: "Al siguiente nivel" }, ready: true },
  { id: "back", label: "", title: { en: "Resources & About the Author", pt: "Recursos e sobre o autor", es: "Recursos y sobre el autor" }, ready: true },
];

// The scene plan: which picture sits behind each beat, André's original photo note,
// and the question we still owe him. Same art in every language.
const HAND_ART: Record<string, SceneArt[]> = {
  opening: [
    { id: "title", bg: "reel", kind: "title", artNote: "Silhouette of a mountain biker against Brasília's golden sunset, red laterite dust in the air." },
    { id: "dedication", bg: "capybara", question: "The capybaras 'judging us from the riverbanks': where do you actually see them on rides?" },
    { id: "note-1", bg: "andre-orange", question: "The book says 16 years in the US (8 Massachusetts, 8 Florida). You left at 14 and came back in 2010: is the 8 + 8 split right?" },
    { id: "note-2", bg: "red-road", question: "Answered: first trail = Tonéis with Luizinho. Follow-up: what year, and what bike were you riding?" },
    { id: "note-3", bg: "lone-tree-sunset", question: "The book has a photo of a young rider (p. 8). Whose child is it, and is it OK to show them on a public website?" },
    { id: "note-4", bg: "overlook-bike" },
  ],
  ch1: [
    { id: "climb", bg: "valley-crest", kind: "chapter", artNote: "Aerial shot of singletrack through golden cerrado, Brasília's skyline on the horizon, late light." },
    { id: "secret", bg: "pedra-dos-amigos" },
    { id: "unknown", bg: "creek-crossing", artNote: "Rider crossing a shallow creek, water splashing, green canopy overhead." },
    { id: "numbers", bg: "campo-sujo", question: "Have you ridden the full 136 km circuit (FLONA, Trilha União, Serrinha)? If yes, there is a story in that." },
    { id: "story-1", bg: "uniao-arch-2018", question: "Answered: Guará II, left at 14, high school in Newton MA, back in 2010." },
    { id: "story-2", bg: "red-road", artNote: "André's bike against a FLONA trail marker, morning mist.", question: "Answered: Unaí (MG), 2015. Follow-up: what was the race called, how long, and how did you finish?" },
    { id: "terrain", bg: "golden-grass" },
    { id: "climate", bg: "lone-tree-sunset", question: "This sunset was shot near Grande Colorado in Oct 2026. Is it a spot you ride to?" },
    { id: "infrastructure", bg: "uniao-map", artNote: "Close-up of a FLONA signpost with difficulty rating, distance and QR code." },
    { id: "community", bg: "group-2018", question: "Answered: Bravos (yellow jerseys). Follow-up: one Bravos moment you will never forget?" },
    { id: "who", bg: "utopia-club" },
    { id: "how", bg: "uniao-mirante", artNote: "Riders at a trailhead at dawn, headlamps on, breath visible in the cool air." },
    { id: "love", bg: "sunset-lake", artNote: "Esplanada at sunset, a lone cyclist with the Congresso glowing behind.", question: "Which 'velho' drops you on every climb? Give me a name and a moment." },
  ],
};

export const BOOK1_ART: Record<string, SceneArt[]> = {
  ...HAND_ART,
  ...Object.fromEntries(Object.entries(IMPORTED).map(([id, d]) => [id, d.art])),
};

/** English text for the whole book: hand-edited opening + chapter 1, imported chapters after. */
export const BOOK1_EN: Record<string, ChapterText> = {
  ...EN_HAND,
  ...Object.fromEntries(Object.entries(IMPORTED).map(([id, d]) => [id, d.text])),
};
