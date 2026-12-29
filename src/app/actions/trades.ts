"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isUploadPath, isUuid } from "@/lib/images/upload-rules";
import { createClient } from "@/lib/supabase/server";
import { MAX_CHARTS } from "@/lib/trading/config";
import { currentDateInTimezone } from "@/lib/trading/date";
import {
  existingImageMetaSchema,
  imageMetaSchema,
  removedImageIdsSchema,
  tradeSchema,
} from "@/lib/validation/trade";
export type TradeActionState =
  { error?: string; fieldErrors?: Record<string, string[]> } | undefined;
/** `replacement-{id}`: the new file of a chart that was reframed. */
const REPLACEMENT = "replacement-";
type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

/** The browser has already put the images in Storage: see `sendImages`. */
export async function saveTrade(
  _: TradeActionState,
  formData: FormData,
): Promise<TradeActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired. Please sign in again." };
  const submittedTradeId = String(formData.get("tradeId") || "");
  const tradeId =
    submittedTradeId ||
    String(formData.get("uploadFolder") || "") ||
    crypto.randomUUID();
  if (!isUuid(tradeId)) return { error: "Invalid trade." };
  const charts = formData.getAll("charts");
  const replacements = new Map(
    [...formData].flatMap(([name, path]) =>
      name.startsWith(REPLACEMENT)
        ? [[name.slice(REPLACEMENT.length), path] as const]
        : [],
    ),
  );
  const isOwn = (path: unknown) => isUploadPath(path, user.id, tradeId);
  if (![...charts, ...replacements.values()].every(isOwn))
    return { error: "Chart upload failed. Please save again." };
  const removed = removedImageIdsSchema.safeParse(
    formData.get("removedImageIds") || "[]",
  );
  if (!removed.success) return { error: "Removed chart list is invalid." };

  const failure = await storeTrade(supabase, {
    userId: user.id,
    tradeId,
    isNew: !submittedTradeId,
    formData,
    charts: charts as string[],
    replacements: replacements as Map<string, string>,
    removedIds: removed.data,
  });
  // The replacements were copied over the charts that they replace.
  const unused = [
    ...(failure ? (charts as string[]) : []),
    ...(replacements.values() as Iterable<string>),
  ];
  if (unused.length) await supabase.storage.from("trade-charts").remove(unused);
  if (failure) return failure;
  // Last, so that a refused save deletes nothing. The trade is saved by now: a
  // chart that could not be deleted is still there on its page, to delete again.
  if (removed.data.length) await deleteCharts(supabase, tradeId, removed.data);
  revalidatePath("/journal");
  revalidatePath("/trades");
  redirect(`/trades/${tradeId}`);
}

/** Checks and saves a trade with its charts, or says why it could not. */
async function storeTrade(
  supabase: ServerSupabaseClient,
  {
    userId,
    tradeId,
    isNew,
    formData,
    charts,
    replacements,
    removedIds,
  }: {
    userId: string;
    tradeId: string;
    isNew: boolean;
    formData: FormData;
    /** Paths of the new charts. */
    charts: string[];
    /** Paths of the reframed charts, by chart. */
    replacements: Map<string, string>;
    /** Charts deleted after the save: they no longer count. */
    removedIds: string[];
  },
): Promise<TradeActionState> {
  const parsed = tradeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return {
      error: "Please review the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  const input = parsed.data;
  const today = currentDateInTimezone(input.timezone);
  if (input.tradeDate > today)
    return {
      error: "Trades cannot be recorded for a future date.",
      fieldErrors: { tradeDate: ["Choose today or an earlier date."] },
    };
  let existingImageCount = 0;
  let nextPosition = 0;
  if (!isNew) {
    const { data: saved, error: savedError } = await supabase
      .from("trade_images")
      .select("id, position")
      .eq("trade_id", tradeId);
    if (savedError) return { error: savedError.message };
    existingImageCount = saved.filter(
      ({ id }) => !removedIds.includes(id),
    ).length;
    // Not the count: after a deletion, it can be the position of a chart.
    nextPosition = Math.max(-1, ...saved.map(({ position }) => position)) + 1;
  }
  if (charts.length && existingImageCount + charts.length > MAX_CHARTS)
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
  if (metaResult.data.length !== charts.length)
    return {
      error: `Chart metadata is incomplete (${charts.length} file${charts.length === 1 ? "" : "s"}, ${metaResult.data.length} description${metaResult.data.length === 1 ? "" : "s"}). Please remove and re-add the affected chart.`,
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
  if ([...replacements.keys()].some((id) => !existingIds.has(id)))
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
    user_id: userId,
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
  if (replacements.size) {
    const error = await replaceCharts(supabase, tradeId, replacements);
    if (error) return { error };
  }
  const imageRows = metaResult.data.map((meta, i) => ({
    trade_id: tradeId,
    storage_path: charts[i],
    image_type: meta.imageType,
    context_id: meta.contextId,
    timeframe: meta.timeframe,
    instrument_symbol: meta.instrumentSymbol,
    capture_preset: meta.capturePreset,
    is_composed: meta.isComposed,
    position: i + nextPosition,
    crop_x: meta.cropX,
    crop_y: meta.cropY,
    crop_width: meta.cropWidth,
    crop_height: meta.cropHeight,
    crop_zoom: meta.cropZoom,
    crop_rotation: meta.cropRotation,
    aspect_ratio: meta.aspectRatio,
  }));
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
}

/** Puts the reframed charts at the address of the saved ones. */
async function replaceCharts(
  supabase: ServerSupabaseClient,
  tradeId: string,
  replacements: Map<string, string>,
) {
  const { data: rows, error: rowsError } = await supabase
    .from("trade_images")
    .select("id, storage_path")
    .eq("trade_id", tradeId)
    .in("id", [...replacements.keys()]);
  if (rowsError) return rowsError.message;
  if (rows.length !== replacements.size)
    return "One or more existing charts are unavailable.";
  const bucket = supabase.storage.from("trade-charts");
  // All read first: a file that is missing must not leave half of them changed.
  const files = await Promise.all(
    rows.map(async (row) => ({
      path: row.storage_path,
      ...(await bucket.download(replacements.get(row.id)!)),
    })),
  );
  for (const { data, error } of files) if (!data) return error.message;
  for (const { path, data } of files) {
    const { error } = await bucket.upload(path, data!, {
      cacheControl: "0",
      contentType: data!.type,
      upsert: true,
    });
    if (error) return error.message;
  }
}

/** Deletes charts of a trade: the rows first, as in `deleteTrade`. */
async function deleteCharts(
  supabase: ServerSupabaseClient,
  tradeId: string,
  ids: string[],
) {
  const { data, error } = await supabase
    .from("trade_images")
    .delete()
    .eq("trade_id", tradeId)
    .in("id", ids)
    .select("storage_path");
  if (error || !data.length) return;
  await supabase.storage
    .from("trade-charts")
    .remove(data.map((image) => image.storage_path));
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
