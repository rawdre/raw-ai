import { describe, expect, it } from "vitest";
import { CHAPTERS, chapterFor, storyClipId } from "./story";
import { STORY_LINES, VOICE_IDS } from "./voice";

describe("story", () => {
  it("has one chapter per day of the 28-day challenge, 7 per week", () => {
    expect(CHAPTERS.map((c) => c.day)).toEqual(Array.from({ length: 28 }, (_, i) => i + 1));
    for (const week of [1, 2, 3, 4]) expect(CHAPTERS.filter((c) => c.week === week)).toHaveLength(7);
  });

  it("maps the Nth workout to chapter N and holds the finale after day 28", () => {
    expect(chapterFor(1).day).toBe(1);
    expect(chapterFor(7).title).toContain("Chefão");
    expect(chapterFor(40).day).toBe(28);
    expect(chapterFor(0).day).toBe(1);
  });

  it("has a narration clip the voice route will serve for every chapter", () => {
    expect(STORY_LINES).toHaveLength(28);
    for (const c of CHAPTERS) expect(VOICE_IDS.has(storyClipId(c.day))).toBe(true);
  });
});
