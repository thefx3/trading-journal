"use server";

import { addDays, format, isValid, parseISO } from "date-fns";
import { z } from "zod";
import { getTradesByIds, getTradesInDateRange } from "@/lib/supabase/queries";
import { createClient } from "@/lib/supabase/server";
import type { Trade } from "@/types/database";

export type MobileFeedPage = {
  trades: Trade[];
  nextBefore: string;
  hasMore: boolean;
};

async function authenticatedClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Your session expired.");
  return supabase;
}

const tradeIdsSchema = z.array(z.string().uuid()).max(100);

/** Trades of the desktop feed, with the signed URLs of their charts. */
export async function loadTrades(ids: string[]): Promise<Trade[]> {
  const parsed = tradeIdsSchema.safeParse(ids);
  if (!parsed.success) throw new Error("Invalid trades.");
  await authenticatedClient();
  return getTradesByIds(parsed.data);
}

export async function loadOlderMobileFeed(
  beforeWeekStart: string,
): Promise<MobileFeedPage> {
  const before = parseISO(beforeWeekStart);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(beforeWeekStart) || !isValid(before))
    throw new Error("Invalid feed cursor.");

  const supabase = await authenticatedClient();
  const start = format(addDays(before, -28), "yyyy-MM-dd");
  const end = format(addDays(before, -1), "yyyy-MM-dd");
  const [trades, olderResult] = await Promise.all([
    getTradesInDateRange(start, end),
    supabase
      .from("trades")
      .select("id")
      .or("trade_status.eq.taken,trade_status.is.null")
      .lt("trade_date", start)
      .limit(1),
  ]);
  if (olderResult.error) throw olderResult.error;
  return {
    trades,
    nextBefore: start,
    hasMore: Boolean(olderResult.data?.length),
  };
}
