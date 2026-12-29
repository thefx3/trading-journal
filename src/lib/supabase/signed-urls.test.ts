import { describe, expect, it } from "vitest";
import { createSignedUrlCache } from "./signed-urls";

function setup() {
  let time = 0;
  let count = 0;
  const batches: string[][] = [];
  const signedUrls = createSignedUrlCache(() => time);
  const sign = async (paths: string[]) => {
    batches.push(paths);
    return paths.map((path) => `${path}?token=${(count += 1)}`);
  };
  return {
    batches,
    wait: (minutes: number) => (time += minutes * 60_000),
    get: (path: string, version?: string, bucket = "charts") =>
      signedUrls(bucket, [{ path, version }], sign).then((urls) =>
        urls.get(path),
      ),
    getAll: (paths: string[]) =>
      signedUrls(
        "charts",
        paths.map((path) => ({ path })),
        sign,
      ),
  };
}

describe("signed URL cache", () => {
  it("reuses a URL, then signs again well before it expires", async () => {
    const { get, wait } = setup();
    const first = await get("a");
    wait(11 * 60);
    expect(await get("a")).toBe(first);
    wait(2 * 60);
    expect(await get("a")).not.toBe(first);
  });

  it("signs again when the file was replaced", async () => {
    const { get } = setup();
    expect(await get("a", "v1")).not.toBe(await get("a", "v2"));
  });

  it("keeps buckets apart", async () => {
    const { get } = setup();
    expect(await get("a")).not.toBe(await get("a", undefined, "media"));
  });

  it("signs each path once, by batches of 100", async () => {
    const { getAll, batches } = setup();
    const paths = Array.from({ length: 150 }, (_, index) => `p${index}`);
    const urls = await getAll([...paths, "p0"]);
    expect(urls.size).toBe(150);
    expect(batches.map((batch) => batch.length)).toEqual([100, 50]);
    await getAll([...paths, "new"]);
    expect(batches.at(-1)).toEqual(["new"]);
  });

  it("leaves out a file that cannot be signed, and tries it again", async () => {
    const signedUrls = createSignedUrlCache();
    const file = [{ path: "gone" }];
    expect((await signedUrls("charts", file, async () => [null])).size).toBe(0);
    const urls = await signedUrls("charts", file, async () => ["back"]);
    expect(urls.get("gone")).toBe("back");
  });
});
