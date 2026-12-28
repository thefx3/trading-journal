import { formatR } from "@/lib/trading/format";
import { cn } from "@/lib/utils";

export function RValue({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "whitespace-nowrap font-medium tabular-nums",
        value > 0
          ? "text-positive"
          : value < 0
            ? "text-negative"
            : "text-muted",
        className,
      )}
    >
      {formatR(value)}
    </span>
  );
}
