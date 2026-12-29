/**
 * Vercel refuses requests over 4.5 MB, and `serverActions.bodySizeLimit` in
 * `next.config.ts` allows as much. The rest is for the other fields.
 */
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

/** Why these files cannot be sent together, or undefined. */
export function uploadTooLarge(files: Pick<File, "size">[]) {
  const total = files.reduce((sum, file) => sum + file.size, 0);
  if (total <= MAX_UPLOAD_BYTES) return;
  const megabytes = (total / 1024 ** 2).toFixed(1);
  return `The new images weigh ${megabytes} MB together, and 4 MB can be sent at once. Save with fewer or lighter images, then add the others.`;
}
