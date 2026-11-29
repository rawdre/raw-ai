import { describe, expect, it } from "vitest";
import { WEEKS, buildSession } from "./calisthenics";
import { ALL_LINES, EVENT_LINES, MOVE_LINES, PUSH_LINES, REST_LINES, cueLines, pushLine, sessionClipIds } from "./voice";

const steps = buildSession(WEEKS[0]);
const ids = (lines: { id: string }[]) => lines.map((l) => l.id);

describe("voice lines", () => {
  it("has unique, URL-safe clip ids", () => {
    const all = ids(ALL_LINES);
    expect(new Set(all).size).toBe(all.length);
    for (const id of all) expect(id).toMatch(/^[a-z0-9-]+$/);
  });
});

describe("cueLines", () => {
  it("names the warm-up move", () => {
    expect(ids(cueLines(steps, 0, 0))).toEqual([MOVE_LINES.marcha.id]);
  });

  it("announces the next move during a rest", () => {
    const rest = steps.findIndex((s) => s.kind === "rest");
    const lines = cueLines(steps, rest, 0);
    expect(REST_LINES.map((l) => l.id)).toContain(lines[0].id);
    expect(lines[1].id).toBe(MOVE_LINES[steps[rest + 1].move].id);
  });

  it("calls out the start of round 2 exactly once", () => {
    const round2 = steps
      .map((_, i) => i)
      .filter((i) => cueLines(steps, i, 0).some((l) => l.id === EVENT_LINES.round2[0].id));
    expect(round2).toHaveLength(1);
    expect(steps[round2[0]]).toMatchObject({ kind: "work", round: 2 });
  });

  it("marks the last work interval and the start of the cool-down", () => {
    const lastWork = steps.map((s) => s.kind).lastIndexOf("work");
    expect(cueLines(steps, lastWork, 0)[0].id).toBe(EVENT_LINES.last[0].id);
    const firstCool = steps.findIndex((s) => s.kind === "cool");
    expect(cueLines(steps, firstCool, 0)[0].id).toBe(EVENT_LINES.cool[0].id);
    expect(ids(cueLines(steps, firstCool + 1, 0))).toEqual([MOVE_LINES[steps[firstCool + 1].move].id]);
  });
});

describe("pushLine", () => {
  it("pushes on every other work interval and never on rests", () => {
    const pushes = steps.map((_, i) => pushLine(steps, i, 3));
    const work = steps.filter((s) => s.kind === "work").length;
    expect(pushes.filter(Boolean)).toHaveLength(Math.floor(work / 2));
    steps.forEach((s, i) => {
      if (s.kind !== "work") expect(pushes[i]).toBeNull();
      else if (pushes[i]) expect(PUSH_LINES).toContain(pushes[i]);
    });
  });
});

describe("sessionClipIds", () => {
  it("covers every clip the session can play", () => {
    const needed = new Set(sessionClipIds(steps));
    steps.forEach((_, i) => {
      for (const l of cueLines(steps, i, i)) expect(needed.has(l.id)).toBe(true);
      const p = pushLine(steps, i, i);
      if (p) expect(needed.has(p.id)).toBe(true);
    });
  });
});
