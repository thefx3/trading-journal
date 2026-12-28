"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A few options shown as plain text; the chosen one has a thin underline. */
export function ChoiceGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
  className,
}: {
  label: string;
  options: readonly { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("flex flex-wrap gap-x-5", className)}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          disabled={disabled}
          onClick={() => onChange(option.value)}
          className={cn(
            "flex h-11 items-center font-medium disabled:opacity-50",
            value === option.value
              ? "text-foreground"
              : "text-muted hover:text-foreground",
          )}
        >
          <span
            className={cn(
              "flex items-center gap-2 border-b-[1.5px] leading-7",
              value === option.value ? "border-primary" : "border-transparent",
            )}
          >
            {option.label}
          </span>
        </button>
      ))}
    </div>
  );
}
