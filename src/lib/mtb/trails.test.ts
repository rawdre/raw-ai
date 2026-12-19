import { describe, expect, it } from "vitest";
import { band, level, recommendTrail, TRAILS } from "./trails";

describe("trail data", () => {
  it("has all 15 trails from the manuscript, numbered 1 to 15", () => {
    expect(TRAILS.map((t) => t.n)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
  });

  it("reads difficulty words into levels and bands", () => {
    expect(level("Beginner")).toBe(1);
    expect(level("Beginner+ (shortened version)")).toBe(1.5);
    expect(level("Intermediate to Intermediate+")).toBe(2);
    expect(level("Advanced+")).toBe(3.5);
    expect(band("Intermediate+")).toBe("intermediate");
    expect(band("Advanced")).toBe("advanced");
  });
});

describe("trail quiz", () => {
  it("sends a first-timer who rides 10 km to a short beginner trail", () => {
    const t = recommendTrail({ experience: 1, range: 10, water: false, north: false });
    expect(level(t.difficulty)).toBeLessThan(2);
    expect(t.km ?? 0).toBeLessThanOrEqual(10);
  });

  it("sends a racer with 100 km legs to an advanced trail", () => {
    const t = recommendTrail({ experience: 4, range: 100, water: false, north: false });
    expect(band(t.difficulty)).toBe("advanced");
  });

  it("favors a water trail for an experienced rider who wants water", () => {
    const t = recommendTrail({ experience: 3, range: 50, water: true, north: false });
    expect([9, 10]).toContain(t.n);
  });
});
