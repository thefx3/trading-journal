import { format, parseISO } from "date-fns";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteTrade } from "@/app/actions/trades";
import { TradeCharts } from "@/components/charts/trade-charts";
import { Page } from "@/components/layout/page";
import { TradeHeading } from "@/components/trades/trade-heading";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/message";
import { getTrade } from "@/lib/supabase/queries";
import { JOURNAL_MODES } from "@/lib/trading/config";
import { capitalize } from "@/lib/trading/format";

export default async function TradePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const trade = await getTrade(id);
  if (!trade) notFound();
  const review = [
    JOURNAL_MODES[trade.journal_mode].label,
    trade.result === "be" ? "Break even" : capitalize(trade.result ?? ""),
    trade.setup_validity && `${capitalize(trade.setup_validity)} setup`,
    trade.execution_quality &&
      `${capitalize(trade.execution_quality)} execution`,
    trade.execution_error &&
      capitalize(trade.execution_error.replaceAll("_", " ")),
  ].filter(Boolean);
  return (
    <Page
      title={format(parseISO(trade.trade_date), "EEEE d MMMM yyyy")}
      back={{ href: `/journal?date=${trade.trade_date}`, label: "Journal" }}
      actions={
        <>
          <Button asChild>
            <Link href={`/trades/${id}/edit`}>Edit</Link>
          </Button>
          <form action={deleteTrade}>
            <input type="hidden" name="id" value={id} />
            <Button variant="destructive">Delete</Button>
          </form>
        </>
      }
    >
      <TradeHeading trade={trade} size="large" />
      <p className="mb-4 mt-1 text-muted">{review.join(", ")}</p>
      {trade.images.length ? (
        <TradeCharts trade={trade} deletable />
      ) : (
        <EmptyState className="rounded-card border border-border">
          No chart
        </EmptyState>
      )}
      {trade.notes ? (
        <p className="mt-6 max-w-[75ch] whitespace-pre-wrap text-base">
          {trade.notes}
        </p>
      ) : null}
    </Page>
  );
}
