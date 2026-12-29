import { describe, expect, it } from "vitest";
import {
  isUploadPath,
  newUploadPath,
  refuseUpload,
  UPLOAD_RULES,
} from "./upload-rules";

const USER = "a0000000-0000-4000-8000-000000000001";
const OTHER = "a0000000-0000-4000-8000-000000000002";
const TRADE = "d0000000-0000-4000-8000-000000000001";
const FILE = "f0000000-0000-4000-8000-000000000001";

describe("upload paths", () => {
  it("accepts the paths given to the browser", () => {
    for (const type of ["image/png", "image/jpeg", "image/webp"])
      expect(isUploadPath(newUploadPath(USER, TRADE, type), USER, TRADE)).toBe(
        true,
      );
  });

  it("refuses any other path", () => {
    for (const path of [
      `${OTHER}/${TRADE}/${FILE}.png`,
      `${USER}/${OTHER}/${FILE}.png`,
      `${USER}/${TRADE}/../${FILE}.png`,
      `${USER}/${TRADE}/${FILE}.svg`,
      `${USER}/${TRADE}/${FILE}.png/x`,
      `${USER}/${TRADE}/`,
      null,
      new File(["x"], "x.png"),
    ])
      expect(isUploadPath(path, USER, TRADE)).toBe(false);
  });
});

describe("refuseUpload", () => {
  const file = { type: "image/png", size: 10 * 1024 * 1024 };

  it("follows the limit of each bucket", () => {
    expect(refuseUpload("trade-charts", [file])).toBeUndefined();
    const larger = { ...file, size: file.size + 1 };
    expect(refuseUpload("trade-charts", [larger])).toContain("10 MB");
    expect(refuseUpload("playbook-media", [larger])).toBeUndefined();
  });

  it("refuses other types, empty files and too many files", () => {
    for (const bad of [
      { ...file, type: "image/svg+xml" },
      { ...file, type: "toString" },
      { ...file, size: 0 },
      { ...file, size: NaN },
    ])
      expect(refuseUpload("trade-charts", [bad])).toBeDefined();
    const { maxFiles } = UPLOAD_RULES["trade-charts"];
    expect(
      refuseUpload("trade-charts", Array(maxFiles + 1).fill(file)),
    ).toBeDefined();
  });
});
