import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Feedback of a form: an error is announced at once, the rest politely. */
export function FormMessage({
  tone = "neutral",
  className,
  children,
}: {
  tone?: "error" | "success" | "neutral";
  className?: string;
  children: ReactNode;
}) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "text-sm",
        tone === "error" && "text-negative",
        tone === "success" && "text-positive",
        tone === "neutral" && "text-muted",
        className,
      )}
    >
      {children}
    </p>
  );
}

export function EmptyState({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "grid min-h-60 place-items-center px-6 text-center text-[17px] text-muted",
        className,
      )}
    >
      <div>{children}</div>
    </div>
  );
}
