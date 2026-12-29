import { notFound } from "next/navigation";
import { Page } from "@/components/layout/page";
import { TradeForm } from "@/components/trades/trade-form";
import {
  getEditableTrade,
  getImageContexts,
  getInstruments,
  getJournalPreferences,
} from "@/lib/supabase/queries";

export default async function EditTradePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [trade, instruments, preferences, imageContexts] = await Promise.all([
    getEditableTrade(id),
    getInstruments(),
    getJournalPreferences(),
    getImageContexts(),
  ]);
  if (!trade) notFound();
  return (
    <Page
      title={`Edit ${trade.instrument.symbol}`}
      back={{ href: `/trades/${id}`, label: "Trade" }}
    >
      <TradeForm
        trade={trade}
        instruments={instruments}
        imageContexts={imageContexts}
        timezone={preferences.timezone}
      />
    </Page>
  );
}
