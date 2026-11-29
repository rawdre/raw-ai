import { describe, expect, it } from "vitest";
import { EMPTY_STATE, type GameState } from "./game";
import { POINTS, dayMissions, dayPoints, parseMeals, parseProfile, scoreOf, weekDays } from "./score";
import { mergeSaved, parseState } from "./sync";

const DAY = "2026-11-25"; // a Wednesday
const NOW = new Date(2026, 10, 25, 15, 0, 0); // local time, same day

function stateWith(patch: Partial<GameState>): GameState {
  return { ...EMPTY_STATE, ...patch };
}

describe("dayPoints", () => {
  it("is zero on an empty day", () => {
    expect(dayPoints(EMPTY_STATE, DAY)).toBe(0);
  });

  it("gives the calisthenics session points", () => {
    expect(dayPoints(stateWith({ cali: { [DAY]: 1 } }), DAY)).toBe(POINTS.cali);
  });

  it("caps movement points per day", () => {
    const log = [{ id: "a", date: DAY, activity: "walk", minutes: 300, km: null }];
    expect(dayPoints(stateWith({ log }), DAY)).toBe(POINTS.moveDayCap);
  });

  it("adds the combo bonus when every mission of the day is done", () => {
    const state = stateWith({
      profile: { goal: "saude", walkMin: 20, meals: "lunch", at: 0 },
      cali: { [DAY]: 1 },
      log: [{ id: "a", date: DAY, activity: "walk", minutes: 20, km: null }],
      meals: { [DAY]: ["almoco"] },
    });
    expect(dayMissions(state, DAY).allDone).toBe(true);
    expect(dayPoints(state, DAY)).toBe(POINTS.cali + 20 + POINTS.meal + POINTS.combo);
  });

  it("withholds the combo while a required meal photo is missing", () => {
    const state = stateWith({
      profile: { goal: "saude", walkMin: 20, meals: "all", at: 0 },
      cali: { [DAY]: 1 },
      log: [{ id: "a", date: DAY, activity: "walk", minutes: 25, km: null }],
      meals: { [DAY]: ["almoco"] },
    });
    expect(dayMissions(state, DAY).allDone).toBe(false);
    expect(dayPoints(state, DAY)).toBe(POINTS.cali + 25 + POINTS.meal);
  });
});

describe("weekDays", () => {
  it("runs from Monday to today", () => {
    expect(weekDays(NOW)).toEqual(["2026-11-23", "2026-11-24", "2026-11-25"]);
  });

  it("is only today on a Monday", () => {
    expect(weekDays(new Date(2026, 10, 23, 9))).toEqual(["2026-11-23"]);
  });
});

describe("scoreOf", () => {
  it("sums the week and counts the streak", () => {
    const state = stateWith({ cali: { "2026-11-22": 1, "2026-11-24": 1, [DAY]: 1 } });
    const score = scoreOf(state, NOW);
    expect(score.today).toBe(POINTS.cali);
    expect(score.week).toBe(2 * POINTS.cali); // Sunday the 22nd belongs to last week
    expect(score.total).toBe(3 * POINTS.cali);
    expect(score.streak).toBe(2);
  });
});

describe("parsing untrusted progress", () => {
  it("rejects bad profiles", () => {
    expect(parseProfile({ goal: "peso", walkMin: 20, meals: "all" })).not.toBeNull();
    expect(parseProfile({ goal: "hack", walkMin: 20, meals: "all" })).toBeNull();
    expect(parseProfile({ goal: "peso", walkMin: 9999, meals: "all" })).toBeNull();
  });

  it("keeps only known meals on valid dates", () => {
    expect(parseMeals({ [DAY]: ["cafe", "pizza", "cafe"], "nope": ["almoco"] })).toEqual({ [DAY]: ["cafe"] });
  });

  it("round-trips meals and profile through parseState", () => {
    const state = stateWith({ meals: { [DAY]: ["jantar"] }, profile: { goal: "forca", walkMin: 30, meals: "all", at: 1 } });
    expect(parseState(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });
});

describe("mergeSaved", () => {
  it("keeps meal photos taken on either phone", () => {
    const a = { updatedAt: 2, state: stateWith({ meals: { [DAY]: ["cafe"] } }) };
    const b = { updatedAt: 1, state: stateWith({ meals: { [DAY]: ["jantar"] } }) };
    expect(mergeSaved(a, b).state.meals[DAY]?.sort()).toEqual(["cafe", "jantar"]);
  });

  it("does not lose goals answered only on the older phone", () => {
    const profile = { goal: "peso" as const, walkMin: 15, meals: "none" as const, at: 1 };
    const a = { updatedAt: 2, state: stateWith({}) };
    const b = { updatedAt: 1, state: stateWith({ profile }) };
    expect(mergeSaved(a, b).state.profile).toEqual(profile);
  });
});
