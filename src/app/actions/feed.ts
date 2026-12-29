"use server";

import { z } from "zod";
import { getTradesByIds } from "@/lib/supabase/queries";
import { createClient } from "@/lib/supabase/server";
import type { Trade } from "@/types/database";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Your session expired.");
}

const tradeIdsSchema = z.array(z.string().uuid()).max(100);

/** Trades of the journal feeds, with the signed URLs of their charts. */
export async function loadTrades(ids: string[]): Promise<Trade[]> {
  const parsed = tradeIdsSchema.safeParse(ids);
  if (!parsed.success) throw new Error("Invalid trades.");
  await requireUser();
  return getTradesByIds(parsed.data);
}
