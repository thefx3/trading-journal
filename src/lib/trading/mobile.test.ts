import { describe, expect, it } from "vitest";
import { mobileModeHref, parseMobileMode } from "./mobile";

describe("mobile trading navigation", () => {
  it("defaults unknown modes to live", () => {
    expect(parseMobileMode(undefined)).toBe("live");
    expect(parseMobileMode("invalid")).toBe("live");
  });

  it.each(["live", "study", "practice", "all"] as const)(
    "accepts the %s mode",
    (mode) => {
      expect(parseMobileMode(mode)).toBe(mode);
    },
  );

  it("keeps live URLs clean and preserves other modes", () => {
    expect(mobileModeHref("/journal/2026-12-08", "live")).toBe(
      "/journal/2026-12-08",
    );
    expect(mobileModeHref("/journal/2026-12-08", "study")).toBe(
      "/journal/2026-12-08?mode=study",
    );
  });
});
