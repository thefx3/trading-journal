import { describe, expect, it } from "vitest";
import { currentDateInTimezone, weekStart } from "./date";

describe("timezone dates", () => {
  it("returns the calendar date in the requested timezone", () => {
    const instant = new Date("2026-12-08T23:30:00.000Z");

    expect(currentDateInTimezone("Europe/Paris", instant)).toBe("2026-12-09");
    expect(currentDateInTimezone("America/New_York", instant)).toBe(
      "2026-12-08",
    );
  });
});

describe("weekStart", () => {
  it("returns the Monday of the week, across months and years", () => {
    expect(weekStart("2026-12-28")).toBe("2026-12-28");
    expect(weekStart("2026-12-27")).toBe("2026-12-21");
    expect(weekStart("2027-01-03")).toBe("2026-12-28");
  });
});
