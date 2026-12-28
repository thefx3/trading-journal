import { StorageCleanup } from "@/components/settings/storage-cleanup";
import { FormMessage } from "@/components/ui/message";
import { calculateStorageEstimate } from "@/lib/storage/estimate";
import { cn } from "@/lib/utils";

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

export function StorageUsage({
  usedBytes,
  quotaBytes,
  imageCount,
  tradeCount,
}: {
  usedBytes: number | null;
  quotaBytes: number;
  imageCount: number;
  tradeCount: number;
}) {
  if (usedBytes == null)
    return (
      <>
        <p className="text-muted">
          Apply the latest Supabase migration to display storage usage.
        </p>
        <StorageCleanup />
      </>
    );
  const remaining = Math.max(0, quotaBytes - usedBytes);
  const percentage = Math.min(
    100,
    quotaBytes > 0 ? (usedBytes / quotaBytes) * 100 : 0,
  );
  const estimate = calculateStorageEstimate(
    usedBytes,
    quotaBytes,
    imageCount,
    tradeCount,
  );
  const warning =
    percentage >= 95
      ? "Storage is almost full. Remove old charts before adding more trades."
      : percentage >= 80
        ? "Storage is running low."
        : null;

  return (
    <>
      <p className="flex items-baseline justify-between gap-4">
        <span>
          <span className="font-medium">{formatBytes(remaining)} left</span>
          <span className="text-muted">
            , {formatBytes(usedBytes)} used of {formatBytes(quotaBytes)}
          </span>
        </span>
        <span className="text-muted">{percentage.toFixed(1)}%</span>
      </p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-track">
        <div
          className={cn(
            "h-full min-w-1 rounded-full",
            warning ? "bg-negative" : "bg-primary-solid",
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {estimate.estimatedImagesRemaining != null ? (
        <p className="mt-3 text-muted">
          Room for about{" "}
          {estimate.estimatedImagesRemaining.toLocaleString("en")} charts or{" "}
          {estimate.estimatedTradesRemaining?.toLocaleString("en") ?? "-"}{" "}
          trades at your current average.
        </p>
      ) : null}
      {warning ? (
        <FormMessage tone="error" className="mt-3">
          {warning}
        </FormMessage>
      ) : null}
      <StorageCleanup />
    </>
  );
}
