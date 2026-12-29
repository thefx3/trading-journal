import { describe, expect, it } from "vitest";
import { uploadTooLarge } from "./upload-limit";

const MB = 1024 ** 2;

describe("uploadTooLarge", () => {
  it("accepts files up to 4 MB together", () => {
    expect(uploadTooLarge([])).toBeUndefined();
    expect(uploadTooLarge([{ size: 3 * MB }, { size: MB }])).toBeUndefined();
  });

  it("explains a refusal", () => {
    expect(uploadTooLarge([{ size: 3 * MB }, { size: 2 * MB }])).toContain(
      "5.0 MB",
    );
  });
});
