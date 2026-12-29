/** Images are sent to Storage by the browser. The buckets apply these too. */
export const UPLOAD_RULES = {
  "trade-charts": {
    maxSize: 10 * 1024 * 1024,
    maxFiles: 12,
    refusal: "Charts must be PNG, JPEG or WebP and no larger than 10 MB.",
  },
  "playbook-media": {
    maxSize: 15 * 1024 * 1024,
    maxFiles: 201,
    refusal: "Every image must be a PNG, JPEG or WebP under 15 MB.",
  },
} as const;
export type UploadBucket = keyof typeof UPLOAD_RULES;
export type UploadFile = { type: string; size: number };

const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && new RegExp(`^${UUID}$`, "i").test(value);
}

/** Why these files cannot be sent, or undefined. */
export function refuseUpload(bucket: UploadBucket, files: UploadFile[]) {
  const { maxFiles, maxSize, refusal } = UPLOAD_RULES[bucket];
  if (files.length > maxFiles) return `Send up to ${maxFiles} images at once.`;
  if (
    files.some(
      ({ type, size }) =>
        !Object.hasOwn(EXTENSIONS, type) || !(size > 0 && size <= maxSize),
    )
  )
    return refusal;
}

export function newUploadPath(userId: string, folder: string, type: string) {
  return `${userId}/${folder}/${crypto.randomUUID()}.${EXTENSIONS[type]}`;
}

/**
 * The browser says where it put a file: only a path that `newUploadPath` can
 * give, in the folder of this user and this trade or chapter, is accepted.
 */
export function isUploadPath(
  path: unknown,
  userId: string,
  folder: string,
): path is string {
  const prefix = `${userId}/${folder}/`;
  return (
    typeof path === "string" &&
    path.startsWith(prefix) &&
    new RegExp(`^${UUID}\\.(png|jpg|webp)$`).test(path.slice(prefix.length))
  );
}
