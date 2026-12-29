import "server-only";
import { isAuthUnavailable } from "./auth-error";
import { fetchAll } from "./fetch-all";
import { createClient } from "./server";
import {
  createSignedUrlCache,
  SIGNED_URL_LIFETIME,
  type SignedFile,
} from "./signed-urls";
import { mainChart } from "@/lib/trading/charts";
import {
  compareTimeframesDescending,
  normalizeJournalMode,
} from "@/lib/trading/config";
import type {
  EditableTrade,
  ImageContext,
  Instrument,
  PlaybookChapter,
  Trade,
  TradeImage,
} from "@/types/database";
import { cache } from "react";
import {
  normalizeColorPalette,
  normalizeTheme,
  type ColorPalette,
  type Theme,
} from "@/lib/appearance";

const TRADE_COLUMNS =
  "id, trade_date, direction, result, realized_r, setup_validity, execution_quality, execution_error, journal_mode, session, notes, created_at, updated_at, instrument:instruments(symbol)";
const IMAGE_COLUMNS =
  "id, image_type, timeframe, position, capture_preset, is_composed, context:image_contexts(legacy_type)";
/** Charts without their file: enough to keep their place. */
const SUMMARY_SELECT = `${TRADE_COLUMNS}, images:trade_images(${IMAGE_COLUMNS})`;
const TRADE_SELECT = `${TRADE_COLUMNS}, images:trade_images(${IMAGE_COLUMNS}, storage_path)`;
const EDITABLE_SELECT = `${TRADE_COLUMNS}, images:trade_images(${IMAGE_COLUMNS}, storage_path, context_id, instrument_symbol, crop_x, crop_y, crop_width, crop_height, crop_zoom, crop_rotation)`;
const RECORDED_TRADE_FILTER = "trade_status.eq.taken,trade_status.is.null";
type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

/** A stored trade. `updated_at` and the paths are not sent to the browser. */
type TradeRow = Omit<Trade, "images"> & {
  updated_at: string;
  images: (TradeImage & { storage_path?: string })[];
};

export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  // Supabase is down: this says nothing about the session.
  if (isAuthUnavailable(error)) throw error;
  return user;
});

const signedUrls = createSignedUrlCache();

function signFiles(
  supabase: ServerSupabaseClient,
  bucket: "trade-charts" | "playbook-media",
  files: SignedFile[],
) {
  return signedUrls(bucket, files, async (paths) => {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrls(paths, SIGNED_URL_LIFETIME);
    if (error) throw error;
    return data.map(({ signedUrl }) => signedUrl);
  });
}

function sortImages(images: TradeRow["images"]) {
  return images.toSorted(
    (a, b) =>
      compareTimeframesDescending(a.timeframe, b.timeframe) ||
      a.position - b.position,
  );
}

/** Signs the charts of the rows, if they come with their path. */
async function toTrades(
  supabase: ServerSupabaseClient,
  rows: TradeRow[],
): Promise<Trade[]> {
  const urls = await signFiles(
    supabase,
    "trade-charts",
    rows.flatMap(({ images, updated_at }) =>
      images.flatMap(({ storage_path }) =>
        // Reframing a chart replaces its file, then updates the trade.
        storage_path ? [{ path: storage_path, version: updated_at }] : [],
      ),
    ),
  );
  return rows.map(({ updated_at, images, ...trade }) => {
    void updated_at;
    return {
      ...trade,
      journal_mode: normalizeJournalMode(trade.journal_mode),
      images: sortImages(images).map(({ storage_path, ...image }) =>
        storage_path ? { ...image, signed_url: urls.get(storage_path) } : image,
      ),
    };
  });
}

export async function getInstruments(): Promise<Instrument[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("instruments")
    .select("*")
    .eq("active", true)
    .order("symbol");
  if (error) throw error;
  return data ?? [];
}

export const getImageContexts = cache(async (): Promise<ImageContext[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("image_contexts")
    .select("*")
    .order("position")
    .order("created_at");
  if (error) throw error;
  return (data ?? []) as ImageContext[];
});

/** Every recorded trade, latest first. */
function readTrades(supabase: ServerSupabaseClient, select: string) {
  return fetchAll<TradeRow>((from, to) =>
    supabase
      .from("trades")
      .select(select, { count: "exact" })
      .or(RECORDED_TRADE_FILTER)
      .order("trade_date", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to),
  );
}

export async function getTrades(): Promise<Trade[]> {
  const supabase = await createClient();
  return toTrades(supabase, await readTrades(supabase, TRADE_SELECT));
}

/** Every trade with its main chart only, for the calendar and profile grids. */
export async function getTradesWithMainChart(): Promise<Trade[]> {
  const supabase = await createClient();
  const rows = await readTrades(supabase, TRADE_SELECT);
  return toTrades(
    supabase,
    rows.map((row) => {
      const main = mainChart(sortImages(row.images));
      return { ...row, images: main ? [main] : [] };
    }),
  );
}

/** Every trade, its charts without their URL. */
export async function getTradeSummaries(): Promise<Trade[]> {
  const supabase = await createClient();
  return toTrades(supabase, await readTrades(supabase, SUMMARY_SELECT));
}

export async function getTradesByIds(ids: string[]): Promise<Trade[]> {
  if (!ids.length) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trades")
    .select(TRADE_SELECT)
    .or(RECORDED_TRADE_FILTER)
    .in("id", ids);
  if (error) throw error;
  const trades = await toTrades(supabase, data as unknown as TradeRow[]);
  const positions = new Map(ids.map((id, index) => [id, index]));
  return trades.toSorted(
    (a, b) => (positions.get(a.id) ?? 0) - (positions.get(b.id) ?? 0),
  );
}

export async function getTradesOfDay(date: string): Promise<Trade[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trades")
    .select(TRADE_SELECT)
    .or(RECORDED_TRADE_FILTER)
    .eq("trade_date", date)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return toTrades(supabase, data as unknown as TradeRow[]);
}

async function readTrade(select: string, id: string): Promise<Trade | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trades")
    .select(select)
    .eq("id", id)
    .or(RECORDED_TRADE_FILTER)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return (await toTrades(supabase, [data as unknown as TradeRow]))[0]!;
}

export function getTrade(id: string) {
  return readTrade(TRADE_SELECT, id);
}

export function getEditableTrade(id: string) {
  return readTrade(EDITABLE_SELECT, id) as Promise<EditableTrade | null>;
}

function normalizePlaybookChapter(chapter: PlaybookChapter): PlaybookChapter {
  return {
    ...chapter,
    sections: (chapter.sections ?? [])
      .toSorted((a, b) => a.position - b.position)
      .map((section) => ({
        ...section,
        slides: (section.slides ?? []).toSorted(
          (a, b) => a.position - b.position,
        ),
      })),
  };
}

async function withSignedPlaybookMedia(
  supabase: ServerSupabaseClient,
  chapters: PlaybookChapter[],
) {
  const normalized = chapters.map(normalizePlaybookChapter);
  const paths = normalized.flatMap((chapter) => [
    ...(chapter.cover_path ? [chapter.cover_path] : []),
    ...chapter.sections.flatMap((section) =>
      section.slides.map((slide) => slide.storage_path),
    ),
  ]);
  // These files are never replaced: a new one has a new path.
  const urls = await signFiles(
    supabase,
    "playbook-media",
    paths.map((path) => ({ path })),
  );
  return normalized.map((chapter) => {
    const firstCourseSlide = chapter.sections
      .find((section) => section.kind === "course")
      ?.slides.at(0);
    return {
      ...chapter,
      cover_url: urls.get(
        chapter.cover_path ?? firstCourseSlide?.storage_path ?? "",
      ),
      sections: chapter.sections.map((section) => ({
        ...section,
        slides: section.slides.map((slide) => ({
          ...slide,
          signed_url: urls.get(slide.storage_path),
        })),
      })),
    };
  });
}

const PLAYBOOK_SELECT =
  "*, sections:playbook_sections(*, slides:playbook_slides(*))";

export async function getPlaybookChapters(): Promise<PlaybookChapter[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("playbook_chapters")
    .select(PLAYBOOK_SELECT)
    .order("position")
    .order("created_at");
  if (error) throw error;
  return withSignedPlaybookMedia(
    supabase,
    (data ?? []) as unknown as PlaybookChapter[],
  );
}

export async function getPlaybookChapter(
  id: string,
): Promise<PlaybookChapter | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("playbook_chapters")
    .select(PLAYBOOK_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return (
    await withSignedPlaybookMedia(supabase, [
      data as unknown as PlaybookChapter,
    ])
  )[0];
}

export type JournalPreferences = {
  timezone: string;
  timeFormat: "12h" | "24h";
  showSeconds: boolean;
  theme: Theme;
  colorPalette: ColorPalette;
  compactProfile: boolean;
};
export const getJournalPreferences = cache(
  async (): Promise<JournalPreferences> => {
    const supabase = await createClient();
    const { data } = await supabase
      .from("profiles")
      .select(
        "timezone, time_format, show_seconds, theme, color_palette, compact_profile",
      )
      .maybeSingle();
    return {
      timezone: data?.timezone ?? "Europe/Paris",
      timeFormat: data?.time_format === "12h" ? "12h" : "24h",
      showSeconds: data?.show_seconds ?? true,
      theme: normalizeTheme(data?.theme),
      colorPalette: normalizeColorPalette(data?.color_palette),
      compactProfile: data?.compact_profile ?? false,
    };
  },
);
