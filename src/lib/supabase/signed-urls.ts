/** How long a signed URL works, in seconds. */
export const SIGNED_URL_LIFETIME = 24 * 3600;
/** Reused for this long: a page can then stay open for 12 hours at least. */
const REUSE_MS = 12 * 3600 * 1000;
const MAX_ENTRIES = 5000;
const BATCH_SIZE = 100;

/** `version` changes when the file at this path is replaced. */
export type SignedFile = { path: string; version?: string };
type Sign = (paths: string[]) => Promise<(string | null | undefined)[]>;

/**
 * Signs files and hands out the same URL again for a while. A signature is
 * different each time, so a new one for the same image makes the image
 * optimizer and the browser start over.
 *
 * Kept in the memory of the server. Only pass paths read through the user's
 * own access rules.
 */
export function createSignedUrlCache(now: () => number = Date.now) {
  const entries = new Map<string, { url: string; signedAt: number }>();

  return async function signedUrls(
    bucket: string,
    files: SignedFile[],
    sign: Sign,
  ) {
    const urls = new Map<string, string>();
    const missing = new Map<string, string>();
    for (const { path, version = "" } of files) {
      const key = `${bucket}/${path}#${version}`;
      const entry = entries.get(key);
      if (entry && now() - entry.signedAt < REUSE_MS) urls.set(path, entry.url);
      else missing.set(path, key);
    }
    const paths = [...missing.keys()];
    const batches = Array.from(
      { length: Math.ceil(paths.length / BATCH_SIZE) },
      (_, index) => paths.slice(index * BATCH_SIZE, (index + 1) * BATCH_SIZE),
    );
    const signedAt = now();
    await Promise.all(
      batches.map(async (batch) => {
        const signed = await sign(batch);
        batch.forEach((path, index) => {
          const url = signed[index];
          if (!url) return;
          const key = missing.get(path)!;
          urls.set(path, url);
          // Deleted first, so that the oldest entries stay in front.
          entries.delete(key);
          entries.set(key, { url, signedAt });
        });
      }),
    );
    for (const key of entries.keys()) {
      if (entries.size <= MAX_ENTRIES) break;
      entries.delete(key);
    }
    return urls;
  };
}
