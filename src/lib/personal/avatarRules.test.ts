import { describe, expect, it } from "vitest";
import { EMPTY_STATUS, MAX_PHOTO_BYTES, MAX_REQUESTS, checkUpload, detectImageType, parseStatus } from "./avatarRules";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const WEBP = new Uint8Array([...Array.from("RIFF", (c) => c.charCodeAt(0)), 0, 0, 0, 0, ...Array.from("WEBP", (c) => c.charCodeAt(0))]);

describe("detectImageType", () => {
  it("recognises jpeg, png and webp by their first bytes", () => {
    expect(detectImageType(JPEG)).toBe("image/jpeg");
    expect(detectImageType(PNG)).toBe("image/png");
    expect(detectImageType(WEBP)).toBe("image/webp");
  });

  it("rejects anything else, whatever it claims to be", () => {
    expect(detectImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(detectImageType(new Uint8Array())).toBeNull();
  });
});

describe("checkUpload", () => {
  it("accepts a real photo from a player with requests left", () => {
    expect(checkUpload(EMPTY_STATUS, JPEG)).toEqual({ ok: true, type: "image/jpeg" });
  });

  it("refuses a second photo while one is waiting in the studio", () => {
    expect(checkUpload({ ...EMPTY_STATUS, state: "pending", requests: 1 }, JPEG)).toEqual({ ok: false, error: "pending" });
  });

  it("refuses once the request limit is used up, even after an avatar is ready", () => {
    expect(checkUpload({ ...EMPTY_STATUS, state: "ready", requests: MAX_REQUESTS }, JPEG)).toEqual({ ok: false, error: "limit" });
  });

  it("refuses empty, oversized and non-image bodies", () => {
    expect(checkUpload(EMPTY_STATUS, new Uint8Array())).toEqual({ ok: false, error: "empty" });
    const big = new Uint8Array(MAX_PHOTO_BYTES + 1);
    big.set(JPEG);
    expect(checkUpload(EMPTY_STATUS, big)).toEqual({ ok: false, error: "too_large" });
    expect(checkUpload(EMPTY_STATUS, new TextEncoder().encode("hello"))).toEqual({ ok: false, error: "not_image" });
  });
});

describe("parseStatus", () => {
  it("falls back to no request for missing or malformed data", () => {
    expect(parseStatus(null)).toEqual(EMPTY_STATUS);
    expect(parseStatus({ state: "hacked", requests: -4, version: "x" })).toEqual(EMPTY_STATUS);
  });

  it("keeps a valid stored status", () => {
    const status = { state: "ready", requests: 2, requestedAt: 123, version: 3 };
    expect(parseStatus(status)).toEqual(status);
  });
});
