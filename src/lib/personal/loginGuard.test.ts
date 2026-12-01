import { describe, expect, it } from "vitest";
import { LOCK_MS, MAX_FAILS, WINDOW_MS, afterFailure, clientKey, isLocked, parseAttempts } from "./loginGuard";

describe("login lockout", () => {
  it("locks after MAX_FAILS wrong passwords inside the window", () => {
    let rec = null as ReturnType<typeof afterFailure> | null;
    for (let i = 0; i < MAX_FAILS - 1; i++) rec = afterFailure(rec, 1000 + i);
    expect(isLocked(rec, 2000)).toBe(false);
    rec = afterFailure(rec, 2000);
    expect(isLocked(rec, 2001)).toBe(true);
    expect(isLocked(rec, 2000 + LOCK_MS + 1)).toBe(false);
  });

  it("starts counting again once the window has passed", () => {
    const old = { fails: MAX_FAILS - 1, first: 0, lockedUntil: 0 };
    const rec = afterFailure(old, WINDOW_MS + 1);
    expect(rec.fails).toBe(1);
    expect(isLocked(rec, WINDOW_MS + 2)).toBe(false);
  });

  it("does not mutate the stored record", () => {
    const old = { fails: 1, first: 0, lockedUntil: 0 };
    afterFailure(old, 10);
    expect(old.fails).toBe(1);
  });

  it("rejects junk and hashes the address", () => {
    expect(parseAttempts("x")).toBeNull();
    expect(parseAttempts({ fails: "9" })).toEqual({ fails: 0, first: 0, lockedUntil: 0 });
    const key = clientKey(new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }));
    expect(key).toMatch(/^[0-9a-f]{32}$/);
    expect(key).not.toContain("1.2.3.4");
  });
});
