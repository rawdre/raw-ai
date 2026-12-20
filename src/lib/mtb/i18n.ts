import { LANGS, type ChapterText, type Lang } from "./types";

export const LANG_LABEL: Record<Lang, string> = { en: "English", pt: "Português", es: "Español" };
export const HTML_LANG: Record<Lang, string> = { en: "en", pt: "pt-BR", es: "es" };

type UiKey = "contents" | "soon" | "scroll" | "pending" | "tip" | "chapter" | "director" | "real" | "question" | "photoNote" | "close" | "prev" | "next" | "page" | "of" | "swipe";

export const UI: Record<Lang, Record<UiKey, string>> = {
  en: { contents: "Contents", soon: "Coming soon", scroll: "Scroll to ride", pending: "Translation coming soon. Showing English for now.", tip: "André's tip", chapter: "Chapter", director: "Director's notes", real: "Real photo", question: "Question for André", photoNote: "André's photo note", close: "Close", prev: "Previous page", next: "Next page", page: "Page", of: "of", swipe: "Swipe or tap the arrows to turn the page" },
  pt: { contents: "Sumário", soon: "Em breve", scroll: "Role para pedalar", pending: "Tradução em breve. Mostrando em inglês por enquanto.", tip: "Dica do André", chapter: "Capítulo", director: "Notas do diretor", real: "Foto real", question: "Pergunta para o André", photoNote: "Nota de foto do André", close: "Fechar", prev: "Página anterior", next: "Próxima página", page: "Página", of: "de", swipe: "Deslize ou toque nas setas para virar a página" },
  es: { contents: "Índice", soon: "Muy pronto", scroll: "Desliza para pedalear", pending: "Traducción muy pronto. Por ahora en inglés.", tip: "Consejo de André", chapter: "Capítulo", director: "Notas del director", real: "Foto real", question: "Pregunta para André", photoNote: "Nota de foto de André", close: "Cerrar", prev: "Página anterior", next: "Página siguiente", page: "Página", of: "de", swipe: "Desliza o toca las flechas para pasar la página" },
};

/** Reads a language from a ?lang= value or a stored choice; anything unknown falls back to English. */
export function parseLang(value: string | null | undefined): Lang {
  return (LANGS as readonly string[]).includes(value ?? "") ? (value as Lang) : "en";
}

/** Text for a chapter in the reader's language, or English with a flag when that translation isn't written yet. */
export function chapterText(
  books: Partial<Record<Lang, Record<string, ChapterText>>>,
  lang: Lang,
  chapterId: string,
): { text: ChapterText; fallback: boolean } | null {
  const own = books[lang]?.[chapterId];
  if (own) return { text: own, fallback: false };
  const en = books.en?.[chapterId];
  return en ? { text: en, fallback: lang !== "en" } : null;
}

export type Span = { text: string; em: boolean };

/** Splits "*word*" markup into plain and italic spans, without ever producing HTML. */
export function parseInline(s: string): Span[] {
  return s
    .split(/(\*[^*]+\*)/g)
    .filter(Boolean)
    .map((part) => (part.length > 2 && part.startsWith("*") && part.endsWith("*") ? { text: part.slice(1, -1), em: true } : { text: part, em: false }));
}
