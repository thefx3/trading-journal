import { describe, expect, it } from "vitest";
import { buildProfileMonths } from "./profile";

describe("profile month grid", () => {
  it("keeps only traded days in compact mode", () => {
    expect(
      buildProfileMonths(
        ["2026-12-08", "2026-12-02", "2026-11-28"],
        "2026-12-10",
        true,
      ),
    ).toEqual([
      { key: "2026-12", days: ["2026-12-08", "2026-12-02"] },
      { key: "2026-11", days: ["2026-11-28"] },
    ]);
  });

  it("keeps calendar days in standard mode", () => {
    const months = buildProfileMonths(["2026-11-28"], "2026-12-03", false);
    expect(months.map((month) => month.key)).toEqual(["2026-12", "2026-11"]);
    expect(months[0]?.days).toEqual(["2026-12-03", "2026-12-02", "2026-12-01"]);
  });
});
