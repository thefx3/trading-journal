"use server";

import {
  isUploadPath,
  isUuid,
  newUploadPath,
  refuseUpload,
  UPLOAD_RULES,
  type UploadBucket,
  type UploadFile,
} from "@/lib/images/upload-rules";
import { createClient } from "@/lib/supabase/server";

export type PreparedUploads =
  | { error: string }
  | { folder: string; uploads: { path: string; url: string }[] };

/**
 * Addresses where the browser can put new images, each for one file. `folder`
 * is the trade or the chapter, or null for a new one.
 */
export async function prepareUploads(
  bucket: UploadBucket,
  folder: string | null,
  files: UploadFile[],
): Promise<PreparedUploads> {
  if (
    !Object.hasOwn(UPLOAD_RULES, bucket) ||
    !Array.isArray(files) ||
    (folder !== null && !isUuid(folder))
  )
    return { error: "Invalid upload." };
  const refusal = refuseUpload(bucket, files);
  if (refusal) return { error: refusal };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired. Please sign in again." };

  const target = folder ?? crypto.randomUUID();
  const signed = await Promise.all(
    files.map(({ type }) =>
      supabase.storage
        .from(bucket)
        .createSignedUploadUrl(newUploadPath(user.id, target, type)),
    ),
  );
  const uploads = signed.flatMap(({ data }) =>
    data ? [{ path: data.path, url: data.signedUrl }] : [],
  );
  if (uploads.length < files.length)
    return {
      error:
        signed.find(({ error }) => error)?.error?.message ??
        "The images could not be sent. Please try again.",
    };
  return { folder: target, uploads };
}

/** Removes images that were just sent and that nothing will use. */
export async function discardUploads(
  bucket: UploadBucket,
  folder: string,
  paths: string[],
) {
  if (
    !Object.hasOwn(UPLOAD_RULES, bucket) ||
    !isUuid(folder) ||
    !Array.isArray(paths)
  )
    return;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  const own = paths.filter((path) => isUploadPath(path, user.id, folder));
  if (own.length) await supabase.storage.from(bucket).remove(own);
}
