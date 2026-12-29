import { discardUploads, prepareUploads } from "../../app/actions/uploads";
import type { UploadBucket } from "./upload-rules";

/** Images sent at the same time. */
const PARALLEL = 4;
const FAILED =
  "The images could not be sent. Check your connection, then save again.";

async function put(url: string, file: File) {
  const body = new FormData();
  body.append("cacheControl", "31536000");
  body.append("", file);
  const response = await fetch(url, { method: "PUT", body });
  if (!response.ok) throw new Error(`Upload refused: ${response.status}`);
}

/**
 * Sends the images of a form straight to Storage, then gives the same form
 * with their paths in place of the files, and `uploadFolder`. The form itself
 * stays small: Vercel refuses requests over 4.5 MB.
 */
export async function sendImages(
  bucket: UploadBucket,
  folder: string | null,
  form: FormData,
): Promise<{ form: FormData } | { error: string }> {
  // An empty file input still sends an empty file.
  const entries = [...form].filter(
    ([, value]) => typeof value === "string" || value.size > 0,
  );
  const files = entries.flatMap(([, value]) =>
    typeof value === "string" ? [] : [value],
  );
  const result = new FormData();
  if (!files.length) {
    for (const [name, value] of entries) result.append(name, value);
    return { form: result };
  }

  let prepared;
  try {
    prepared = await prepareUploads(
      bucket,
      folder,
      files.map(({ type, size }) => ({ type, size })),
    );
  } catch {
    return { error: FAILED };
  }
  if ("error" in prepared) return prepared;
  const { uploads, folder: target } = prepared;

  const queue = files.map((file, index) => ({ file, url: uploads[index].url }));
  const work = async () => {
    for (let next = queue.shift(); next; next = queue.shift())
      await put(next.url, next.file);
  };
  const workers = await Promise.allSettled(
    Array.from({ length: PARALLEL }, () =>
      work().catch((error) => {
        queue.length = 0;
        throw error;
      }),
    ),
  );
  if (workers.some(({ status }) => status === "rejected")) {
    await discardUploads(
      bucket,
      target,
      uploads.map(({ path }) => path),
    ).catch(() => {});
    return { error: FAILED };
  }

  let index = 0;
  for (const [name, value] of entries)
    result.append(
      name,
      typeof value === "string" ? value : uploads[index++].path,
    );
  result.set("uploadFolder", target);
  return { form: result };
}
