import { describe, expect, it } from "vitest";
import { currentDateInTimezone } from "./date";

describe("timezone dates", () => {
  it("returns the calendar date in the requested timezone", () => {
    const instant = new Date("2026-12-08T23:30:00.000Z");

    expect(currentDateInTimezone("Europe/Paris", instant)).toBe("2026-12-09");
    expect(currentDateInTimezone("America/New_York", instant)).toBe(
      "2026-12-08",
    );
  });
});
