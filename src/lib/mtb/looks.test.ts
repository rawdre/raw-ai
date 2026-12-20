import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ASSETS } from "./assets";
import { backdropLooks, comicSrc } from "./looks";

describe("backdropLooks", () => {
  it("shows a photo real the first time, then comic, then dreamy, then comic again", () => {
    expect(backdropLooks(["a", "b", "a", "c", "a", "a2", "a"])).toEqual(["photo", "photo", "comic", "photo", "dream", "photo", "comic"]);
  });

  it("keeps one look across back-to-back scenes on the same picture", () => {
    expect(backdropLooks(["a", "a", "b", "a", "a"])).toEqual(["photo", "photo", "photo", "comic", "comic"]);
  });

  it("leaves pictures that can't be stylized (the video) real every time", () => {
    expect(backdropLooks(["v", "x", "v"], (k) => k !== "v")).toEqual(["photo", "photo", "photo"]);
  });
});

describe("comic files", () => {
  it("has a drawn version on disk for every photo", () => {
    for (const a of Object.values(ASSETS)) {
      if (a.kind === "video") continue;
      expect(comicSrc(a.src)).not.toBe(a.src);
      expect(existsSync(join(process.cwd(), "public", comicSrc(a.src))), comicSrc(a.src)).toBe(true);
    }
  });
});
