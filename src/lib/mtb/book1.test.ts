import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ASSETS } from "./assets";
import { BOOK1_ART, BOOK1_CHAPTERS, BOOK1_EN as EN } from "./book1/chapters";
import { chapterText, parseInline, parseLang } from "./i18n";
import { BOOK1_ES, BOOK1_PT } from "./book1/translations";
import { LANGS } from "./types";

const PUBLIC = join(process.cwd(), "public");

describe("Book 1 content", () => {
  it("gives every scene a background that is a known asset with a file on disk", () => {
    for (const scenes of Object.values(BOOK1_ART)) {
      for (const scene of scenes) {
        const asset = ASSETS[scene.bg];
        expect(asset, `${scene.id} → ${scene.bg}`).toBeDefined();
        expect(existsSync(join(PUBLIC, asset.src)), asset.src).toBe(true);
        if (asset.poster) expect(existsSync(join(PUBLIC, asset.poster)), asset.poster).toBe(true);
      }
    }
  });

  it("has English text for every scene of every ready chapter, and no orphan text", () => {
    for (const ch of BOOK1_CHAPTERS.filter((c) => c.ready)) {
      const art = BOOK1_ART[ch.id];
      expect(art, ch.id).toBeDefined();
      const text = EN[ch.id];
      expect(text, ch.id).toBeDefined();
      expect(Object.keys(text.scenes).sort()).toEqual(art.map((s) => s.id).sort());
    }
  });

  it("titles every chapter in all three languages", () => {
    for (const ch of BOOK1_CHAPTERS) for (const l of LANGS) expect(ch.title[l].trim(), `${ch.id}/${l}`).not.toBe("");
  });
});

describe("translations", () => {
  const shape = (x: unknown): unknown =>
    Array.isArray(x) ? x.map(shape) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shape(v)])) : typeof x;

  it.each([["pt", BOOK1_PT], ["es", BOOK1_ES]] as const)("%s has every chapter with the same scenes and structure as English", (_l, book) => {
    for (const ch of BOOK1_CHAPTERS) {
      expect(book[ch.id], ch.id).toBeDefined();
      expect(shape(book[ch.id]), ch.id).toEqual(shape(EN[ch.id]));
    }
  });

  it("never leaves an unbalanced italic marker", () => {
    const strings = (x: unknown): string[] => (typeof x === "string" ? [x] : Array.isArray(x) ? x.flatMap(strings) : x && typeof x === "object" ? Object.values(x).flatMap(strings) : []);
    for (const book of [EN, BOOK1_PT, BOOK1_ES]) for (const s of strings(book)) expect((s.match(/\*/g) ?? []).length % 2, s).toBe(0);
  });
});

describe("language helpers", () => {
  it("accepts en, pt and es and falls back to English for anything else", () => {
    expect(parseLang("pt")).toBe("pt");
    expect(parseLang("es")).toBe("es");
    expect(parseLang("fr")).toBe("en");
    expect(parseLang(null)).toBe("en");
  });

  it("serves English with a fallback flag when a translation is missing", () => {
    expect(chapterText({ en: EN }, "pt", "ch1")).toEqual({ text: EN.ch1, fallback: true });
    expect(chapterText({ en: EN }, "en", "ch1")?.fallback).toBe(false);
    expect(chapterText({ en: EN }, "en", "nope")).toBeNull();
  });

  it("turns *word* into an italic span and leaves the rest plain", () => {
    expect(parseInline("ride the *cerrado* today")).toEqual([
      { text: "ride the ", em: false },
      { text: "cerrado", em: true },
      { text: " today", em: false },
    ]);
    expect(parseInline("no markup")).toEqual([{ text: "no markup", em: false }]);
  });
});
