/** Copies kept by `public/sw.js`, which reads the same cache names. */
const PRIVATE_CACHES = [
  "risknote-pages-",
  "risknote-images-",
  "risknote-saved-",
];

/** Deletes the trades and charts saved on this device. */
export async function clearOfflineCopies() {
  if (!("caches" in window)) return;
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => PRIVATE_CACHES.some((start) => name.startsWith(start)))
      .map((name) => caches.delete(name)),
  );
}
