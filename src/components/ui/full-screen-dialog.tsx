"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Dialog } from "radix-ui";
import type { ReactNode } from "react";

/** Full-screen viewer: Escape closes it, the arrow keys and buttons browse. */
export function FullScreenDialog({
  title,
  item,
  onClose,
  onPrevious,
  onNext,
  children,
}: {
  title: string;
  /** What the arrows browse, for their accessible name: "chart", "slide". */
  item: string;
  onClose: () => void;
  /** Missing at the first item. */
  onPrevious?: () => void;
  /** Missing at the last item. */
  onNext?: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") onPrevious?.();
            if (event.key === "ArrowRight") onNext?.();
          }}
          className="fixed inset-0 z-[100] flex flex-col bg-background pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-foreground outline-none"
        >
          <div className="flex h-14 shrink-0 items-center justify-between px-5">
            <Dialog.Title className="truncate font-medium">
              {title}
            </Dialog.Title>
            <Dialog.Close className="icon-button -mr-2" aria-label="Close">
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          </div>
          <div className="flex min-h-0 flex-1 items-center lg:px-4">
            <button
              type="button"
              aria-label={`Previous ${item}`}
              disabled={!onPrevious}
              onClick={onPrevious}
              className="icon-button max-lg:hidden"
            >
              <ChevronLeft aria-hidden className="size-5" />
            </button>
            <div className="flex h-full min-w-0 flex-1 flex-col">
              {children}
            </div>
            <button
              type="button"
              aria-label={`Next ${item}`}
              disabled={!onNext}
              onClick={onNext}
              className="icon-button max-lg:hidden"
            >
              <ChevronRight aria-hidden className="size-5" />
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
