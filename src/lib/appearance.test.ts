import { describe, expect, it } from "vitest";
import { normalizeColorPalette, normalizeTheme } from "./appearance";

describe("appearance preferences", () => {
  it("keeps supported themes and falls back safely", () => {
    expect(normalizeTheme("light")).toBe("light");
    expect(normalizeTheme("system")).toBe("system");
    expect(normalizeTheme("unknown")).toBe("dark");
  });

  it("keeps supported palettes and defaults to blue", () => {
    expect(normalizeColorPalette("sage")).toBe("sage");
    expect(normalizeColorPalette("amber")).toBe("amber");
    expect(normalizeColorPalette(null)).toBe("blue");
  });
});
