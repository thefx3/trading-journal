"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MAX_CHARTS } from "@/lib/trading/config";
import { currentDateInTimezone } from "@/lib/trading/date";
import {
  existingImageMetaSchema,
  imageMetaSchema,
  tradeSchema,
} from "@/lib/validation/trade";
export type TradeActionState =
  { error?: string; fieldErrors?: Record<string, string[]> } | undefined;
const FILE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_FILE_SIZE = 10 * 1024 * 1024;

export async function saveTrade(
  _: TradeActionState,
  formData: FormData,
): Promise<TradeActionState> {
  const parsed = tradeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return {
      error: "Please review the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired. Please sign in again." };
  const input = parsed.data;
  const submittedTradeId = String(formData.get("tradeId") || "");
  const tradeId = submittedTradeId || crypto.randomUUID();
  const files = formData
    .getAll("charts")
    .filter((v): v is File => v instanceof File && v.size > 0);
  const existingFiles = formData
    .getAll("existingCharts")
    .filter((v): v is File => v instanceof File && v.size > 0);
  const today = currentDateInTimezone(input.timezone);
  if (input.tradeDate > today)
    return {
      error: "Trades cannot be recorded for a future date.",
      fieldErrors: { tradeDate: ["Choose today or an earlier date."] },
    };
  if (
    [...files, ...existingFiles].some(
      (file) => !FILE_TYPES.has(file.type) || file.size > MAX_FILE_SIZE,
    )
  )
    return {
      error: "Charts must be PNG, JPEG or WebP and no larger than 10 MB.",
    };
  let existingImageCount = 0;
  if (submittedTradeId) {
    const { count, error: imageCountError } = await supabase
      .from("trade_images")
      .select("id", { count: "exact", head: true })
      .eq("trade_id", tradeId);
    if (imageCountError) return { error: imageCountError.message };
    existingImageCount = count ?? 0;
  }
  if (files.length && existingImageCount + files.length > MAX_CHARTS)
    return { error: `A trade can contain up to ${MAX_CHARTS} charts.` };
  let imageMeta: unknown;
  try {
    imageMeta = JSON.parse(String(formData.get("imageMeta") || "[]"));
  } catch {
    return { error: "Chart metadata is invalid." };
  }
  const metaResult = imageMetaSchema.safeParse(imageMeta);
  if (!metaResult.success)
    return {
      error: `Chart metadata is invalid: ${metaResult.error.issues[0]?.message ?? "unknown validation error"}`,
    };
  if (metaResult.data.length !== files.length)
    return {
      error: `Chart metadata is incomplete (${files.length} file${files.length === 1 ? "" : "s"}, ${metaResult.data.length} description${metaResult.data.length === 1 ? "" : "s"}). Please remove and re-add the affected chart.`,
    };
  let existingImageMeta: unknown = [];
  try {
    existingImageMeta = JSON.parse(
      String(formData.get("existingImageMeta") || "[]"),
    );
  } catch {
    return { error: "Existing chart metadata is invalid." };
  }
  const existingMetaResult =
    existingImageMetaSchema.safeParse(existingImageMeta);
  if (!existingMetaResult.success)
    return { error: "Existing chart crop metadata is invalid." };
  const existingIds = new Set(existingMetaResult.data.map((meta) => meta.id));
  if (
    existingFiles.some(
      (file) => !existingIds.has(file.name.replace(/\.webp$/i, "")),
    )
  )
    return { error: "Existing chart replacement metadata is invalid." };
  const contextIds = [
    ...new Set([
      ...metaResult.data.map((meta) => meta.contextId),
      ...existingMetaResult.data.map((meta) => meta.contextId),
    ]),
  ];
  if (contextIds.length) {
    const { data: ownedContexts, error: contextError } = await supabase
      .from("image_contexts")
      .select("id")
      .in("id", contextIds);
    if (contextError || ownedContexts?.length !== contextIds.length)
      return { error: "One or more chart contexts are unavailable." };
  }
  const derivedResult =
    input.realizedR > 0 ? "win" : input.realizedR < 0 ? "loss" : "be";
  const payload = {
    id: tradeId,
    user_id: user.id,
    instrument_id: input.instrumentId,
    setup_id: null,
    trade_date: input.tradeDate,
    entry_at: null,
    direction: input.direction,
    planned_rr: null,
    result: derivedResult,
    realized_r: input.realizedR,
    setup_validity: input.setupValidity,
    execution_quality: input.executionQuality,
    trade_status: "taken" as const,
    theoretical_r: null,
    execution_error: input.executionError,
    journal_mode: input.journalMode,
    setup_found: true,
    session: input.session,
    session_override: true,
    notes: input.notes || null,
    visibility: "private" as const,
  };
  const uploaded: string[] = [];
  const imageRows: Record<string, unknown>[] = [];
  try {
    if (existingFiles.length) {
      const replacementIds = existingFiles.map((file) =>
        file.name.replace(/\.webp$/i, ""),
      );
      const { data: existingRows, error: existingRowsError } = await supabase
        .from("trade_images")
        .select("id, storage_path")
        .eq("trade_id", tradeId)
        .in("id", replacementIds);
      if (existingRowsError || existingRows?.length !== existingFiles.length)
        throw (
          existingRowsError ??
          new Error("One or more existing charts are unavailable.")
        );
      const rowsById = new Map(existingRows.map((row) => [row.id, row]));
      for (const file of existingFiles) {
        const row = rowsById.get(file.name.replace(/\.webp$/i, ""));
        if (!row) throw new Error("Existing chart replacement is incomplete.");
        const { error } = await supabase.storage
          .from("trade-charts")
          .upload(row.storage_path, file, {
            cacheControl: "0",
            contentType: file.type,
            upsert: true,
          });
        if (error) throw error;
      }
    }
    const uploadResults = await Promise.all(
      files.map(async (file, i) => {
        const ext = file.name.split(".").pop()?.toLowerCase() || "png";
        const path = `${user.id}/${tradeId}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage
          .from("trade-charts")
          .upload(path, file, {
            cacheControl: "31536000",
            contentType: file.type,
            upsert: false,
          });
        if (error) return { error, path, row: null };
        const meta = metaResult.data[i];
        return {
          error: null,
          path,
          row: {
            trade_id: tradeId,
            storage_path: path,
            image_type: meta.imageType,
            context_id: meta.contextId,
            timeframe: meta.timeframe,
            instrument_symbol: meta.instrumentSymbol,
            capture_preset: meta.capturePreset,
            is_composed: meta.isComposed,
            position: i + existingImageCount,
            crop_x: meta.cropX,
            crop_y: meta.cropY,
            crop_width: meta.cropWidth,
            crop_height: meta.cropHeight,
            crop_zoom: meta.cropZoom,
            crop_rotation: meta.cropRotation,
            aspect_ratio: meta.aspectRatio,
          },
        };
      }),
    );
    uploaded.push(
      ...uploadResults
        .filter((result) => !result.error)
        .map((result) => result.path),
    );
    const failedUpload = uploadResults.find((result) => result.error);
    if (failedUpload?.error) throw failedUpload.error;
    imageRows.push(
      ...uploadResults.flatMap((result) => (result.row ? [result.row] : [])),
    );
  } catch (error) {
    if (uploaded.length)
      await supabase.storage.from("trade-charts").remove(uploaded);
    return {
      error:
        error instanceof Error
          ? error.message
          : "Chart upload failed. No database changes were saved.",
    };
  }
  const existingRows = existingMetaResult.data.map((meta) => ({
    id: meta.id,
    context_id: meta.contextId,
    image_type: meta.imageType,
    timeframe: meta.timeframe,
    instrument_symbol: meta.instrumentSymbol,
    crop_x: meta.cropX,
    crop_y: meta.cropY,
    crop_width: meta.cropWidth,
    crop_height: meta.cropHeight,
    crop_zoom: meta.cropZoom,
    crop_rotation: meta.cropRotation,
    aspect_ratio: meta.aspectRatio,
  }));
  const { error: saveError } = await supabase.rpc("save_trade_bundle", {
    p_trade: payload,
    p_study_entries: [],
    p_images: imageRows,
    p_existing_images: existingRows,
  });
  if (saveError) {
    if (uploaded.length)
      await supabase.storage.from("trade-charts").remove(uploaded);
    const migrationMissing =
      saveError.message.includes("save_trade_bundle") ||
      saveError.message.includes("schema cache") ||
      saveError.message.includes("context_id");
    return {
      error: migrationMissing
        ? "The latest Risknote database migrations have not been applied to Supabase."
        : saveError.message,
    };
  }
  revalidatePath("/journal");
  revalidatePath("/trades");
  redirect(`/trades/${tradeId}`);
}

export async function deleteTrade(formData: FormData) {
  const id = String(formData.get("id"));
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data, error: imagesError } = await supabase
    .from("trade_images")
    .select("storage_path")
    .eq("trade_id", id);
  if (imagesError) throw new Error(imagesError.message);
  const paths = data.map((image) => image.storage_path);
  // The rows first: a file left behind is harmless and Settings removes it, a
  // trade without its files is lost.
  const { error } = await supabase.from("trades").delete().eq("id", id);
  if (error) throw new Error(error.message);
  if (paths.length) await supabase.storage.from("trade-charts").remove(paths);
  revalidatePath("/journal");
  revalidatePath("/trades");
  redirect("/trades");
}
export async function deleteTradeImage(formData: FormData) {
  const imageId = String(formData.get("imageId"));
  const tradeId = String(formData.get("tradeId"));
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data, error } = await supabase
    .from("trade_images")
    .select("storage_path")
    .eq("id", imageId)
    .single();
  if (error) throw error;
  // The row first, as in `deleteTrade`.
  const { error: deleteError } = await supabase
    .from("trade_images")
    .delete()
    .eq("id", imageId);
  if (deleteError) throw deleteError;
  await supabase.storage.from("trade-charts").remove([data.storage_path]);
  revalidatePath(`/trades/${tradeId}`);
}
