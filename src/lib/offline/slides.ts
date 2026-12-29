import { startServiceWorker } from "./service-worker";

/** Slides the user chose to keep. `public/sw.js` writes and reads this cache. */
const SAVED = "risknote-saved-v1";
/** Copies it keeps by itself of what is opened. */
const OPENED = ["risknote-pages-v1", "risknote-images-v1"];

/** A slide without its token, which changes on each visit. */
export function slideFile(signedUrl: string) {
  return signedUrl.split("?")[0]!;
}

export async function savedSlideFiles() {
  if (!("caches" in window) || !(await caches.has(SAVED)))
    return new Set<string>();
  const entries = await (await caches.open(SAVED)).keys();
  return new Set(
    entries.flatMap(({ url }) => new URL(url).searchParams.get("file") ?? []),
  );
}

/** Saves a chapter page and the given slides. False when something failed. */
export async function saveSlides(
  chapterId: string,
  slides: string[],
  onSlide: () => void,
) {
  const worker = await startServiceWorker();
  if (!worker) return false;
  // Asks the browser not to delete them when space runs low.
  void navigator.storage?.persist?.().catch(() => {});
  return new Promise<boolean>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data }: MessageEvent<{ ok?: boolean }>) => {
      if (data.ok === undefined) return onSlide();
      port1.close();
      resolve(data.ok);
    };
    worker.postMessage(
      { type: "save-slides", path: `/playbook/${chapterId}`, slides },
      [port2],
    );
  });
}

/**
 * Removes slides from the device: those chosen, and the copies kept when the
 * chapter was opened. `withPage` removes the chapter page too.
 */
export async function removeSlides(
  chapterId: string,
  slides: string[],
  withPage: boolean,
) {
  const files = new Set(slides.map(slideFile));
  for (const name of [SAVED, ...OPENED]) {
    const cache = await caches.open(name);
    for (const entry of await cache.keys()) {
      const file = new URL(entry.url).searchParams.get("file");
      if (file && files.has(file)) await cache.delete(entry);
    }
    if (withPage) await cache.delete(`/playbook/${chapterId}`);
  }
}
