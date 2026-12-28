import { ChevronDown } from "lucide-react";
import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** A native select that reads as plain text. */
export function TextSelect({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span
      className={cn(
        "relative inline-flex min-w-0 items-center font-medium",
        className,
      )}
    >
      <select
        className="h-11 min-w-0 appearance-none bg-background pr-5 [field-sizing:content] [font:inherit] disabled:opacity-50"
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-0 size-3.5"
      />
    </span>
  );
}
