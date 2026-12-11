import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { TradeForm } from "@/components/trades/trade-form";
import {
  getInstruments,
  getImageContexts,
  getJournalPreferences,
  getTrade,
} from "@/lib/supabase/queries";
export default async function EditTradePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [trade, instruments, preferences, imageContexts] = await Promise.all([
    getTrade(id),
    getInstruments(),
    getJournalPreferences(),
    getImageContexts(),
  ]);
  if (!trade) notFound();
  return (
    <>
      <PageHeader
        title={`Edit ${trade.instrument.symbol}`}
        description="Update the occurrence or add new charts."
        controls={false}
      />
      <TradeForm
        trade={trade}
        instruments={instruments}
        imageContexts={imageContexts}
        timezone={preferences.timezone}
      />
    </>
  );
}
