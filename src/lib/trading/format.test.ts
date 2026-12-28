import { describe, expect, it } from "vitest";
import { countLabel, formatR, tradeSummary } from "./format";

describe("formatR", () => {
  it("shows an explicit sign and no useless decimal", () => {
    expect([2, 2.5, -1, 0].map((value) => formatR(value))).toEqual([
      "+2R",
      "+2.5R",
      "−1R",
      "0R",
    ]);
  });

  it("hides floating point noise and never shows a negative zero", () => {
    expect(formatR(0.1 + 0.2)).toBe("+0.3R");
    expect(formatR(-0.04)).toBe("0R");
  });

  it("can show more decimals for averages", () => {
    expect(formatR(0.75, 2)).toBe("+0.75R");
  });
});

describe("trade labels", () => {
  it("names the mode only when it is not live", () => {
    const trade = { direction: "short", session: "asia" } as const;
    expect(tradeSummary({ ...trade, journal_mode: "live" })).toBe(
      "Short, Asia",
    );
    expect(tradeSummary({ ...trade, journal_mode: "study" })).toBe(
      "Short, Asia, Study",
    );
    expect(
      tradeSummary({ ...trade, direction: null, journal_mode: "live" }),
    ).toBe("Asia");
  });

  it("counts in the singular and the plural", () => {
    expect(countLabel(1, "trade")).toBe("1 trade");
    expect(countLabel(0, "entry", "entries")).toBe("0 entries");
  });
});
