import Link from "next/link";
import { format } from "date-fns";
import { ArrowLeft, Plus } from "lucide-react";
import { notFound } from "next/navigation";
import { deleteTrade } from "@/app/actions/trades";
import { FeedImageGallery } from "@/components/journal/feed-image-gallery";
import { JournalModeMarker } from "@/components/trades/journal-mode";
import { RValue } from "@/components/trades/result";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { SESSION_LABELS } from "@/lib/trading/config";
import { getTrade } from "@/lib/supabase/queries";

function capitalize(value: string | null) {
  return value ? `${value[0].toUpperCase()}${value.slice(1)}` : "—";
}

export default async function TradePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const trade = await getTrade(id);
  if (!trade) notFound();
  const titleDate = format(
    new Date(`${trade.trade_date}T12:00:00`),
    "d MMMM yyyy",
  );
  return (
    <>
      <header className="mb-6 flex min-w-0 items-center gap-3 sm:mb-8">
        <Link
          href="/journal"
          aria-label="Go back"
          className="control-square shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h1 className="min-w-0 flex-1 truncate border-l-2 border-primary/45 pl-3.5 text-xl font-semibold tracking-[-0.025em] sm:text-2xl">
          {titleDate}
        </h1>
        <Button asChild variant="primary" className="shrink-0">
          <Link href="/trades/new" prefetch>
            <Plus className="h-4 w-4" />
            Add
          </Link>
        </Button>
      </header>
      <Panel className="ambient-panel mb-8 overflow-hidden p-0">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-4 sm:p-5">
          <JournalModeMarker mode={trade.journal_mode} />
          <div className="min-w-0 text-sm">
            <p className="truncate text-secondary">
              <strong className="font-semibold text-foreground">
                {trade.instrument.symbol}
              </strong>
              <span className="mx-2 text-border">|</span>
              {capitalize(trade.direction)}
              <span className="mx-2 text-border">|</span>
              {SESSION_LABELS[trade.session]}
            </p>
            <p className="mt-2 truncate text-muted">
              {capitalize(trade.setup_validity)}
              <span className="mx-2 text-border">|</span>
              {capitalize(trade.execution_quality)}
              <span className="mx-2 text-border">|</span>
              <span
                className={
                  trade.result === "win"
                    ? "text-positive"
                    : trade.result === "loss"
                      ? "text-negative"
                      : "text-muted"
                }
              >
                {trade.result === "be" ? "BE" : capitalize(trade.result)}
              </span>
            </p>
          </div>
          {trade.realized_r != null ? (
            <RValue
              value={Number(trade.realized_r)}
              className="self-center text-xl font-semibold sm:text-2xl"
            />
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-border/70 p-3 sm:flex sm:justify-end sm:px-5">
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <Link href={`/trades/${id}/edit`}>Edit</Link>
          </Button>
          <form action={deleteTrade} className="w-full sm:w-auto">
            <input type="hidden" name="id" value={id} />
            <Button variant="destructive" className="w-full sm:w-auto">
              Delete
            </Button>
          </form>
        </div>
      </Panel>
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section>
          {trade.images.length ? (
            <FeedImageGallery
              images={trade.images}
              symbol={trade.instrument.symbol}
              date={trade.trade_date}
              variant="detail"
              tradeId={id}
            />
          ) : (
            <div className="rounded-lg border border-dashed border-border py-20 text-center text-sm text-muted">
              No charts attached.
            </div>
          )}
        </section>
        <aside className="grid content-start gap-6">
          {trade.notes ? (
            <section>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-secondary">
                Notes
              </h2>
              <p className="whitespace-pre-wrap text-sm leading-6 text-muted">
                {trade.notes}
              </p>
            </section>
          ) : null}
        </aside>
      </div>
    </>
  );
}
