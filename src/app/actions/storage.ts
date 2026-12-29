"use server";

import { revalidatePath } from "next/cache";
import { fetchAll } from "@/lib/supabase/fetch-all";
import { createClient } from "@/lib/supabase/server";

export type StorageCleanupState =
  { status: "idle" | "success" | "error"; message?: string } | undefined;

/** Folders listed at the same time. */
const PARALLEL = 10;
const REMOVE_BATCH = 100;
/** A newer file can belong to a trade that is being saved in another tab. */
const GRACE_MS = 60 * 60 * 1000;

async function listAll(
  storage: Awaited<ReturnType<typeof createClient>>["storage"],
  path: string,
) {
  const entries: { name: string; id: string | null; created_at?: string }[] =
    [];
  let offset = 0;

  while (true) {
    const { data, error } = await storage.from("trade-charts").list(path, {
      limit: 100,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) throw error;
    entries.push(
      ...(data ?? []).map(({ name, id, created_at }) => ({
        name,
        id,
        created_at: created_at ?? undefined,
      })),
    );
    if (!data || data.length < 100) break;
    offset += data.length;
  }
  return entries;
}

export async function cleanupOrphanedCharts(
  _: StorageCleanupState,
): Promise<StorageCleanupState> {
  void _;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return {
      status: "error",
      message: "Your session expired. Please sign in again.",
    };

  try {
    const folders = (await listAll(supabase.storage, user.id))
      .filter((entry) => !entry.id)
      .map((folder) => `${user.id}/${folder.name}`);
    const newest = Date.now() - GRACE_MS;
    const storedPaths: string[] = [];
    for (let i = 0; i < folders.length; i += PARALLEL) {
      const listed = await Promise.all(
        folders.slice(i, i + PARALLEL).map(async (folder) => {
          const files = await listAll(supabase.storage, folder);
          return files
            .filter(
              ({ id, created_at }) =>
                id && !(Date.parse(created_at ?? "") > newest),
            )
            .map((file) => `${folder}/${file.name}`);
        }),
      );
      storedPaths.push(...listed.flat());
    }

    // Read after the files, and in full: a chart missing from this list is
    // deleted.
    const rows = await fetchAll<{ storage_path: string }>((from, to) =>
      supabase
        .from("trade_images")
        .select("storage_path", { count: "exact" })
        .order("id")
        .range(from, to),
    );
    const referenced = new Set(rows.map(({ storage_path }) => storage_path));
    const orphaned = storedPaths.filter((path) => !referenced.has(path));
    for (let i = 0; i < orphaned.length; i += REMOVE_BATCH) {
      const { error } = await supabase.storage
        .from("trade-charts")
        .remove(orphaned.slice(i, i + REMOVE_BATCH));
      if (error) throw error;
    }
    revalidatePath("/settings");
    return {
      status: "success",
      message: orphaned.length
        ? `${orphaned.length} unused chart${orphaned.length === 1 ? "" : "s"} removed.`
        : "No unused charts found.",
    };
  } catch (error) {
    return {
      status: "error",
      message:
        error instanceof Error ? error.message : "Storage cleanup failed.",
    };
  }
}
