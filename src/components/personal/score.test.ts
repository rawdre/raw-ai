import { describe, expect, it } from "vitest";
import { EMPTY_STATE, type GameState, type LogEntry } from "./game";
import { POINTS, completedDays, dayMissions, dayPoints, parseMeals, parseProfile, scoreOf, sportTotals, weekDays, type Profile } from "./score";
import { mergeSaved, parseState } from "./sync";

const DAY = "2026-11-25"; // a Wednesday
const NOW = new Date(2026, 10, 25, 15, 0, 0); // local time, same day

function stateWith(patch: Partial<GameState>): GameState {
  return { ...EMPTY_STATE, ...patch };
}
const log = (activity: string, minutes: number, km: number | null = null, date = DAY): LogEntry => ({ id: `${activity}-${minutes}-${km}`, date, activity, minutes, km });

const CYCLIST: Profile = {
  goal: "forca",
  missions: [
    { kind: "bike", unit: "km", target: 20 },
    { kind: "gym", unit: "min", target: 45 },
  ],
  meals: "none",
  at: 0,
};

describe("dayPoints", () => {
  it("is zero on an empty day", () => {
    expect(dayPoints(EMPTY_STATE, DAY)).toBe(0);
  });

  it("gives the calisthenics session points", () => {
    expect(dayPoints(stateWith({ cali: { [DAY]: 1 } }), DAY)).toBe(POINTS.cali);
  });

  it("scores everything logged, chosen mission or not", () => {
    // Cyclist did a ride, the gym, a fight class AND the calistenia: all of it counts.
    const state = stateWith({ profile: CYCLIST, cali: { [DAY]: 1 }, log: [log("bike", 60, 22), log("gym", 50), log("fight", 40)] });
    expect(dayPoints(state, DAY)).toBe(POINTS.cali + 60 + 50 + 40 + POINTS.combo);
  });

  it("caps movement points per day only against typos", () => {
    expect(dayPoints(stateWith({ log: [log("walk", 3000)] }), DAY)).toBe(POINTS.moveDayCap);
  });

  it("counts André's road and MTB rides toward the bike mission", () => {
    const state = stateWith({ profile: CYCLIST, log: [log("road", 40, 15), log("mtb", 30, 8)] });
    expect(sportTotals(state.log, DAY, "bike")).toEqual({ minutes: 70, km: 23 });
    expect(dayMissions(state, DAY).missions[0].done).toBe(true);
  });
});

describe("dayMissions", () => {
  it("measures km missions in km and minute missions in minutes", () => {
    const state = stateWith({ profile: CYCLIST, log: [log("bike", 90, 18), log("gym", 45)] });
    const [bike, gym] = dayMissions(state, DAY).missions;
    expect(bike).toMatchObject({ progress: 18, done: false });
    expect(gym).toMatchObject({ progress: 45, done: true });
  });

  it("gives the combo only when every chosen mission and meal photo is done", () => {
    const profile: Profile = { goal: "saude", missions: [{ kind: "cali", unit: "min", target: 15 }, { kind: "walk", unit: "min", target: 20 }], meals: "lunch", at: 0 };
    const missing = stateWith({ profile, cali: { [DAY]: 1 }, log: [log("walk", 20)] });
    expect(dayMissions(missing, DAY).allDone).toBe(false);
    const complete = { ...missing, meals: { [DAY]: ["almoco" as const] } };
    expect(dayMissions(complete, DAY).allDone).toBe(true);
    expect(dayPoints(complete, DAY)).toBe(POINTS.cali + 20 + POINTS.meal + POINTS.combo);
  });
});

describe("completedDays (one story chapter per completed day)", () => {
  it("counts only days where every chosen mission was done, whatever the sport", () => {
    const state = stateWith({
      profile: CYCLIST,
      log: [
        log("bike", 60, 25, "2026-11-23"), log("gym", 45, null, "2026-11-23"), // complete
        log("bike", 60, 25, "2026-11-24"), // gym missing
        log("road", 50, 21, DAY), log("gym", 50, null, DAY), // complete (road counts as bike)
      ],
    });
    expect(completedDays(state)).toBe(2);
  });

  it("does not need calistenia when the player did not choose it", () => {
    expect(completedDays(stateWith({ profile: CYCLIST, cali: { [DAY]: 1 } }))).toBe(0);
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
  it("accepts chosen missions and rejects bad ones", () => {
    expect(parseProfile(CYCLIST)).toEqual(CYCLIST);
    expect(parseProfile({ ...CYCLIST, goal: "hack" })).toBeNull();
    expect(parseProfile({ ...CYCLIST, missions: [{ kind: "gym", unit: "km", target: 5 }] })).toBeNull(); // gym has no km
    expect(parseProfile({ ...CYCLIST, missions: [{ kind: "bike", unit: "km", target: 99999 }] })).toBeNull();
  });

  it("upgrades the first goals format (daily walk minutes)", () => {
    expect(parseProfile({ goal: "peso", walkMin: 30, meals: "all", at: 1 })?.missions).toEqual([
      { kind: "cali", unit: "min", target: 15 },
      { kind: "walk", unit: "min", target: 30 },
    ]);
  });

  it("keeps only known meals on valid dates", () => {
    expect(parseMeals({ [DAY]: ["cafe", "pizza", "cafe"], nope: ["almoco"] })).toEqual({ [DAY]: ["cafe"] });
  });

  it("round-trips meals and profile through parseState", () => {
    const state = stateWith({ meals: { [DAY]: ["jantar"] }, profile: CYCLIST });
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
    const a = { updatedAt: 2, state: stateWith({}) };
    const b = { updatedAt: 1, state: stateWith({ profile: CYCLIST }) };
    expect(mergeSaved(a, b).state.profile).toEqual(CYCLIST);
  });
});
