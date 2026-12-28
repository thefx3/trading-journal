"use client";

import { ChevronDown } from "lucide-react";
import { Popover } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A panel opened from a word, for choices that do not fit in a select. */
export function TextPopover({
  label,
  trigger,
  active = false,
  open,
  onOpenChange,
  className,
  children,
}: {
  label: string;
  /** Replaces the default "text and arrow" button. */
  trigger?: ReactNode;
  /** The label shows a chosen value, not the default one. */
  active?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger asChild>
        {trigger ?? (
          <button
            type="button"
            className={cn(
              "flex h-11 items-center gap-1.5",
              active && "text-primary",
            )}
          >
            {label}
            <ChevronDown aria-hidden className="size-3.5" />
          </button>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label={label}
          align="start"
          collisionPadding={12}
          // Focus the panel, not its first field, which would look selected.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
          className={cn(
            "z-[60] w-72 rounded-card border border-border bg-background p-3 text-foreground shadow-[0_12px_32px_-12px_rgb(0_0_0/0.25)] outline-none",
            className,
          )}
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
