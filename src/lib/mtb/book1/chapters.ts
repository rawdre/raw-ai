import type { ChapterMeta, SceneArt } from "../types";

// Table of contents for Book 1, in all three languages. `ready` flips on as each
// chapter is built, so the reader (and André) can see progress in the menu.
export const BOOK1_CHAPTERS: ChapterMeta[] = [
  { id: "opening", label: "", title: { en: "Red Dirt & Big Skies", pt: "Terra Vermelha & Céu Imenso", es: "Tierra Roja y Cielos Inmensos" }, ready: true },
  { id: "ch1", part: "I", label: "1", title: { en: "Why Brasília Is an MTB Paradise", pt: "Por que Brasília é um paraíso do MTB", es: "Por qué Brasília es un paraíso del MTB" }, ready: true },
  { id: "ch2", part: "I", label: "2", title: { en: "Brasília Beyond Politics", pt: "Brasília além da política", es: "Brasília más allá de la política" }, ready: false },
  { id: "ch3", part: "II", label: "3", title: { en: "Choosing Your Bike", pt: "Escolhendo sua bike", es: "Cómo elegir tu bici" }, ready: false },
  { id: "ch4", part: "II", label: "4", title: { en: "Essential Gear", pt: "Equipamento essencial", es: "Equipo esencial" }, ready: false },
  { id: "ch5", part: "II", label: "5", title: { en: "Preparing for Your Ride", pt: "Preparando seu pedal", es: "Preparando tu salida" }, ready: false },
  { id: "ch6", part: "III", label: "6", title: { en: "Beginner Trails", pt: "Trilhas para iniciantes", es: "Senderos para principiantes" }, ready: false },
  { id: "ch7", part: "III", label: "7", title: { en: "Intermediate Trails", pt: "Trilhas intermediárias", es: "Senderos intermedios" }, ready: false },
  { id: "ch8", part: "III", label: "8", title: { en: "Advanced Trails", pt: "Trilhas avançadas", es: "Senderos avanzados" }, ready: false },
  { id: "ch9", part: "III", label: "9", title: { en: "FLONA & the National Park", pt: "FLONA e o Parque Nacional", es: "FLONA y el Parque Nacional" }, ready: false },
  { id: "ch10", part: "III", label: "10", title: { en: "Day Trips & Beyond", pt: "Bate-voltas e além", es: "Escapadas y más allá" }, ready: false },
  { id: "ch11", part: "IV", label: "11", title: { en: "The Community", pt: "A comunidade", es: "La comunidad" }, ready: false },
  { id: "ch12", part: "IV", label: "12", title: { en: "Events & Races", pt: "Eventos e provas", es: "Eventos y carreras" }, ready: false },
  { id: "ch13", part: "IV", label: "13", title: { en: "Bike Camp & Training", pt: "Bike Camp e treino", es: "Bike Camp y entrenamiento" }, ready: false },
  { id: "ch14", part: "V", label: "14", title: { en: "Taking It to the Next Level", pt: "Indo para o próximo nível", es: "Al siguiente nivel" }, ready: false },
];

// The scene plan: which picture sits behind each beat, André's original photo note,
// and the question we still owe him. Same art in every language.
export const BOOK1_ART: Record<string, SceneArt[]> = {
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
