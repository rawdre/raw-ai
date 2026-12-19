// Shapes for the interactive MTB book series. Text lives per language; art and
// director notes live once per scene, so a translation can never drift the pictures.

export const LANGS = ["en", "pt", "es"] as const;
export type Lang = (typeof LANGS)[number];

/** Key of a picture or clip in ASSETS (src/lib/mtb/assets.ts). */
export type AssetKey = string;

export type Stat = { value: number; suffix?: string; label: string };

/** One scroll beat: a background that fills the screen and the words that ride over it. */
export type SceneText = {
  heading?: string;
  /** Paragraphs. *word* renders as italics (Portuguese terms, emphasis). */
  body: string[];
  tip?: string;
  stats?: Stat[];
  quote?: string;
};

export type SceneArt = {
  id: string;
  bg: AssetKey;
  kind?: "title" | "chapter" | "text";
  /** André's own 📸 note from the manuscript: the picture he imagined here. */
  artNote?: string;
  /** What we still need to ask André about the truth behind this scene. */
  question?: string;
};

export type ChapterMeta = {
  id: string;
  part?: string;
  label: string;
  title: Record<Lang, string>;
  ready: boolean;
};

export type ChapterText = { label: string; title: string; scenes: Record<string, SceneText> };
