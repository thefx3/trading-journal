import { addDays, format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";

export function MobileWeekTimeline({
  weekStart,
  activeDate,
}: {
  weekStart: string;
  activeDate: string;
}) {
  const days = Array.from({ length: 7 }, (_, index) =>
    format(addDays(parseISO(weekStart), index), "yyyy-MM-dd"),
  );
  const activeIndex = Math.max(0, days.indexOf(activeDate));

  return (
    <div
      aria-label="Current position in the week"
      className="border-y border-border/80 bg-background/94 px-2.5 py-2 backdrop-blur-xl"
    >
      <div className="grid grid-cols-7 gap-1">
        {days.map((date, index) => {
          const active = date === activeDate;
          return (
            <div
              key={date}
              aria-current={active ? "date" : undefined}
              className="min-w-0 text-center"
            >
              <span
                className={cn(
                  "block truncate text-[9px] font-semibold uppercase tracking-wide text-subtle",
                  active && "text-foreground",
                )}
              >
                {format(parseISO(date), "EEE")}
              </span>
              <span
                className={cn(
                  "mt-0.5 block font-mono text-[10px] text-muted",
                  active && "font-semibold text-primary",
                )}
              >
                {format(parseISO(date), "d")}
              </span>
              <span
                className={cn(
                  "mx-auto mt-1 block h-0.5 w-full rounded-full bg-border/70 transition-colors",
                  index < activeIndex && "bg-primary/25",
                  active && "bg-primary",
                )}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
