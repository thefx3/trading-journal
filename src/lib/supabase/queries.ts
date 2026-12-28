import "server-only";
import { createClient } from "./server";
import {
  compareTimeframesDescending,
  normalizeJournalMode,
} from "@/lib/trading/config";
import type {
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

const TRADE_SELECT =
  "*, instrument:instruments(*), images:trade_images(*, context:image_contexts(*)), study_entries:study_entries(*)";
const RECORDED_TRADE_FILTER = "trade_status.eq.taken,trade_status.is.null";
const SIGNED_URL_BATCH_SIZE = 100;
type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

async function createSignedUrlMap(
  supabase: ServerSupabaseClient,
  bucket: "trade-charts" | "playbook-media",
  paths: string[],
) {
  const uniquePaths = [...new Set(paths)];
  const batches = Array.from(
    { length: Math.ceil(uniquePaths.length / SIGNED_URL_BATCH_SIZE) },
    (_, index) =>
      uniquePaths.slice(
        index * SIGNED_URL_BATCH_SIZE,
        (index + 1) * SIGNED_URL_BATCH_SIZE,
      ),
  );
  const batchResults = await Promise.all(
    batches.map(async (batch) => {
      const { data, error } = await supabase.storage
        .from(bucket)
        .createSignedUrls(batch, 3600);
      if (error) throw error;
      return batch.flatMap((path, index) => {
        const signedUrl = data?.[index]?.signedUrl;
        return signedUrl ? [[path, signedUrl] as const] : [];
      });
    }),
  );
  return new Map<string, string>(batchResults.flat());
}

function normalizeTrade(trade: Trade): Trade {
  return {
    ...trade,
    journal_mode: normalizeJournalMode(trade.journal_mode),
    setup_found: trade.setup_found ?? true,
    images: (trade.images ?? []).toSorted(
      (a, b) =>
        compareTimeframesDescending(a.timeframe, b.timeframe) ||
        a.position - b.position,
    ),
    study_entries: (trade.study_entries ?? []).toSorted(
      (a, b) => a.position - b.position,
    ),
  };
}

async function withSignedImages(
  supabase: ServerSupabaseClient,
  trades: Trade[],
) {
  const normalized = trades.map(normalizeTrade);
  const paths = normalized.flatMap((trade) =>
    trade.images.map((image) => image.storage_path),
  );
  if (!paths.length) return normalized;
  const urls = await createSignedUrlMap(supabase, "trade-charts", paths);
  return normalized.map((trade) => ({
    ...trade,
    images: trade.images.map((image) => ({
      ...image,
      signed_url: urls.get(image.storage_path),
    })),
  }));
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

export async function getTrades(): Promise<Trade[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trades")
    .select(TRADE_SELECT)
    .or(RECORDED_TRADE_FILTER)
    .order("trade_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return withSignedImages(supabase, (data ?? []) as unknown as Trade[]);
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
  const trades = await withSignedImages(
    supabase,
    (data ?? []) as unknown as Trade[],
  );
  const positions = new Map(ids.map((id, index) => [id, index]));
  return trades.toSorted(
    (a, b) => (positions.get(a.id) ?? 0) - (positions.get(b.id) ?? 0),
  );
}

export async function getTradesInDateRange(
  startDate: string,
  endDate: string,
): Promise<Trade[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trades")
    .select(TRADE_SELECT)
    .or(RECORDED_TRADE_FILTER)
    .gte("trade_date", startDate)
    .lte("trade_date", endDate)
    .order("trade_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return withSignedImages(supabase, (data ?? []) as unknown as Trade[]);
}

export async function getMobileProfileTrades(): Promise<Trade[]> {
  const supabase = await createClient();
  const [tradesResult, imagesResult] = await Promise.all([
    supabase
      .from("trades")
      .select("*, instrument:instruments(*), study_entries:study_entries(*)")
      .or(RECORDED_TRADE_FILTER)
      .order("trade_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("trade_images")
      .select("*, context:image_contexts(*)")
      .order("position"),
  ]);
  if (tradesResult.error) throw tradesResult.error;
  if (imagesResult.error) throw imagesResult.error;

  const firstImageByTrade = new Map<string, TradeImage>();
  // The grid shows the highest timeframe; on a tie, the first position.
  for (const image of (imagesResult.data ?? []) as unknown as TradeImage[]) {
    const current = firstImageByTrade.get(image.trade_id);
    if (
      !current ||
      compareTimeframesDescending(image.timeframe, current.timeframe) < 0
    )
      firstImageByTrade.set(image.trade_id, image);
  }
  const images = [...firstImageByTrade.values()];
  const paths = images.map((image) => image.storage_path);
  const urls = await createSignedUrlMap(supabase, "trade-charts", paths);

  return (tradesResult.data ?? []).map((row) => {
    const trade = row as unknown as Trade;
    const image = firstImageByTrade.get(trade.id);
    return normalizeTrade({
      ...trade,
      images: image
        ? [{ ...image, signed_url: urls.get(image.storage_path) }]
        : [],
      study_entries: trade.study_entries ?? [],
    });
  });
}

export async function getTradeSummaries(): Promise<Trade[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trades")
    .select(
      "*, instrument:instruments(*), images:trade_images(id,timeframe,position,context_id,context:image_contexts(*)), study_entries:study_entries(*)",
    )
    .or(RECORDED_TRADE_FILTER)
    .order("trade_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((trade) => normalizeTrade(trade as unknown as Trade));
}

export async function getTrade(id: string): Promise<Trade | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trades")
    .select(TRADE_SELECT)
    .eq("id", id)
    .or(RECORDED_TRADE_FILTER)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return (await withSignedImages(supabase, [data as unknown as Trade]))[0];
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
  const paths = [
    ...new Set(
      normalized.flatMap((chapter) => [
        ...(chapter.cover_path ? [chapter.cover_path] : []),
        ...chapter.sections.flatMap((section) =>
          section.slides.map((slide) => slide.storage_path),
        ),
      ]),
    ),
  ];
  if (!paths.length) return normalized;
  const urls = await createSignedUrlMap(supabase, "playbook-media", paths);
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
