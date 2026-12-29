"use server";

import { z } from "zod";
import { getCurrentUser, getTradesByIds } from "@/lib/supabase/queries";
import type { Trade } from "@/types/database";

const tradeIdsSchema = z.array(z.string().uuid()).max(100);

/** Trades of the journal feeds, with the signed URLs of their charts. */
export async function loadTrades(ids: string[]): Promise<Trade[]> {
  const parsed = tradeIdsSchema.safeParse(ids);
  if (!parsed.success) throw new Error("Invalid trades.");
  if (!(await getCurrentUser())) throw new Error("Your session expired.");
  return getTradesByIds(parsed.data);
}
