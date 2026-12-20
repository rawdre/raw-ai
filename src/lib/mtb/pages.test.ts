import { describe, expect, it } from "vitest";
import { parsePage, placePictures, spreadOf, turn } from "./pages";

describe("placePictures", () => {
  it("shows every picture exactly once", () => {
    const keys = ["a", "b", "a", "c", "b", "a", "d"];
    const placed = placePictures(keys, keys.map(() => false));
    const shown = placed.filter(Boolean);
    expect(new Set(shown).size).toBe(shown.length);
    expect(new Set(shown)).toEqual(new Set(["a", "b", "c", "d"]));
  });

  it("only puts a picture on a page that asked for that picture", () => {
    const keys = ["a", "b", "a", "c", "b", "a"];
    placePictures(keys, keys.map(() => false)).forEach((p, i) => {
      if (p) expect(p).toBe(keys[i]);
    });
  });

  it("gives anchor pages (cover, chapter openers) their picture first", () => {
    const keys = ["a", "x", "y", "a"];
    expect(placePictures(keys, [false, false, false, true])).toEqual([null, "x", "y", "a"]);
  });

  it("spreads a repeated picture away from its neighbours", () => {
    // "a" could sit on page 1 (right after b) or page 5 (far from it): it should pick 5.
    const keys = ["b", "a", "c", "c", "c", "a"];
    const placed = placePictures(keys, [true, false, false, false, false, false]);
    expect(placed[5]).toBe("a");
    expect(placed[1]).toBeNull();
    expect(placed.filter(Boolean)).toHaveLength(3);
  });

  it("handles an empty book", () => {
    expect(placePictures([], [])).toEqual([]);
  });
});

describe("spreadOf / turn", () => {
  it("shows one page at a time on phones", () => {
    expect(spreadOf(4, false, 10)).toEqual([4]);
    expect(turn(4, 1, false, 10)).toBe(5);
    expect(turn(4, -1, false, 10)).toBe(3);
  });

  it("opens the book in spreads on wide screens: cover alone, then pairs", () => {
    expect(spreadOf(0, true, 10)).toEqual([0]);
    expect(spreadOf(1, true, 10)).toEqual([1, 2]);
    expect(spreadOf(2, true, 10)).toEqual([1, 2]);
    expect(turn(0, 1, true, 10)).toBe(1);
    expect(turn(2, 1, true, 10)).toBe(3);
    expect(turn(3, -1, true, 10)).toBe(1);
    expect(turn(1, -1, true, 10)).toBe(0);
  });

  it("keeps the last spread whole and stops at both ends", () => {
    expect(spreadOf(9, true, 10)).toEqual([9]);
    expect(turn(9, 1, true, 10)).toBe(9);
    expect(turn(9, 1, false, 10)).toBe(9);
    expect(turn(0, -1, false, 10)).toBe(0);
  });
});

describe("parsePage", () => {
  it("reads 1-based links and rejects junk or out-of-range pages", () => {
    expect(parsePage("#p12", 50)).toBe(11);
    expect(parsePage("3", 50)).toBe(2);
    expect(parsePage("#p0", 50)).toBeNull();
    expect(parsePage("#p99", 50)).toBeNull();
    expect(parsePage("#ch3", 50)).toBeNull();
    expect(parsePage(null, 50)).toBeNull();
  });
});
