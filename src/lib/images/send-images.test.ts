import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { discardUploads, prepareUploads } from "../../app/actions/uploads";
import { sendImages } from "./send-images";

vi.mock("../../app/actions/uploads", () => ({
  prepareUploads: vi.fn(),
  discardUploads: vi.fn(async () => {}),
}));

const image = (name: string) => new File([name], name, { type: "image/png" });
const put = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", put);
  put.mockResolvedValue({ ok: true });
  vi.mocked(prepareUploads).mockImplementation(async (_, folder, files) => ({
    folder: folder ?? "new",
    uploads: files.map((_, i) => ({ path: `path-${i}`, url: `url-${i}` })),
  }));
});
afterEach(() => vi.unstubAllGlobals());

describe("sendImages", () => {
  it("replaces each file by its own path and keeps the order", async () => {
    const form = new FormData();
    form.append("notes", "kept");
    for (let i = 0; i < 6; i++) form.append("charts", image(`c${i}`));
    form.append("replacement-x", image("r"));
    const sent = await sendImages("trade-charts", null, form);
    if ("error" in sent) throw new Error(sent.error);
    expect(sent.form.get("notes")).toBe("kept");
    expect(sent.form.getAll("charts")).toEqual(
      [0, 1, 2, 3, 4, 5].map((i) => `path-${i}`),
    );
    expect(sent.form.get("replacement-x")).toBe("path-6");
    expect(sent.form.get("uploadFolder")).toBe("new");
    const contents = Object.fromEntries(
      await Promise.all(
        put.mock.calls.map(async ([url, { body }]) => [
          url,
          await body.get("").text(),
        ]),
      ),
    );
    expect(contents["url-0"]).toBe("c0");
    expect(contents["url-6"]).toBe("r");
  });

  it("sends nothing without images", async () => {
    const form = new FormData();
    form.append("notes", "only");
    form.append("charts", new File([], ""));
    const sent = await sendImages("trade-charts", null, form);
    if ("error" in sent) throw new Error(sent.error);
    expect([...sent.form]).toEqual([["notes", "only"]]);
    expect(prepareUploads).not.toHaveBeenCalled();
  });

  it("removes what was sent when one image fails", async () => {
    put.mockImplementation(async (url: string) => ({ ok: url !== "url-1" }));
    const form = new FormData();
    form.append("charts", image("a"));
    form.append("charts", image("b"));
    expect(await sendImages("trade-charts", "t", form)).toHaveProperty("error");
    expect(discardUploads).toHaveBeenCalledWith("trade-charts", "t", [
      "path-0",
      "path-1",
    ]);
  });

  it("gives the reason of the server", async () => {
    vi.mocked(prepareUploads).mockResolvedValue({ error: "Too heavy." });
    const form = new FormData();
    form.append("charts", image("a"));
    expect(await sendImages("trade-charts", null, form)).toEqual({
      error: "Too heavy.",
    });
    expect(put).not.toHaveBeenCalled();
  });
});
