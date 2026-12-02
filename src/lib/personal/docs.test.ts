import { describe, expect, it } from "vitest";
import { docUrl } from "./docs";

describe("private doc links", () => {
  it("builds a link only for safe ids", () => {
    expect(docUrl("handoff-juridico")).toBe("/api/personal/doc/handoff-juridico");
    expect(docUrl("../secret")).toBeNull();
    expect(docUrl("a/b")).toBeNull();
    expect(docUrl("")).toBeNull();
  });
});
