import { describe, expect, it } from "vitest";
import type { HealthData, Quest } from "@/lib/personal/types";
import { EMPTY_STATE, fundStatus, parseMoney, questItemKey, questProgress, totalXp } from "./game";
import { parseState } from "./sync";

const quest: Quest = {
  id: "certidao",
  name: "Certidão",
  when: "Agora",
  xp: 1000,
  goal: "",
  steps: [{ title: "1", items: [{ id: "a", text: "A" }, { id: "b", text: "B" }] }],
};
const game = { activities: [], habits: [], story: [], quests: [quest] } as unknown as HealthData["game"];

describe("priority missions", () => {
  it("counts ticked checklist items", () => {
    const state = { ...EMPTY_STATE, story: [questItemKey(quest, "a")] };
    expect(questProgress(quest, state)).toEqual({ done: 1, total: 2 });
  });

  it("pays XP only when the mission itself is done", () => {
    expect(totalXp({ ...EMPTY_STATE, story: ["certidao:a", "certidao:b"] }, game)).toBe(0);
    expect(totalXp({ ...EMPTY_STATE, story: ["certidao"] }, game)).toBe(1000);
  });

  it("keeps valid notes and drops junk keys", () => {
    const parsed = parseState({ v: 1, notes: { "certidao:atendimento": "123", "../x": "y", "a:b": 5 } });
    expect(parsed?.notes).toEqual({ "certidao:atendimento": "123" });
  });
});

describe("money goal", () => {
  it("reads Brazilian and plain amounts", () => {
    expect(parseMoney("R$ 7.140,50")).toBe(7140.5);
    expect(parseMoney("2.000")).toBe(2000);
    expect(parseMoney("1500")).toBe(1500);
    expect(parseMoney("")).toBe(0);
  });

  it("counts days left including the deadline and the amount per day", () => {
    const fund = { target: 7140, deadline: "2026-12-18", currency: "BRL" as const };
    const s = fundStatus(fund, "1.140", "2026-12-01");
    expect(s).toMatchObject({ saved: 1140, left: 6000, days: 18 });
    expect(s.perDay).toBeCloseTo(333.33, 1);
    expect(fundStatus(fund, "8000", "2026-12-20")).toMatchObject({ left: 0, days: 0, perDay: 0 });
  });
});
