import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const WIDTHS = { full: "", narrow: "mx-auto w-full max-w-[960px]" };

/** Margins and title shared by every page except the journal. */
export function Page({
  title,
  meta,
  back,
  actions,
  width = "full",
  className,
  children,
}: {
  title: string;
  meta?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
  width?: keyof typeof WIDTHS;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("px-5 py-4 lg:px-10 lg:py-6", className)}>
      <div className={WIDTHS[width]}>
        {back ? (
          <Link
            href={back.href}
            scroll={!back.href.startsWith("/journal?")}
            className="-ml-1.5 flex h-11 w-fit items-center gap-1 text-muted hover:text-foreground"
          >
            <ChevronLeft aria-hidden className="size-4" />
            {back.label}
          </Link>
        ) : null}
        <header className="flex min-h-11 flex-wrap items-center justify-between gap-x-5">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3.5">
            <h1 className="text-2xl font-semibold leading-tight tracking-[-0.03em] lg:text-[28px]">
              {title}
            </h1>
            {meta ? <div className="text-muted">{meta}</div> : null}
          </div>
          {actions ? (
            <div className="flex flex-wrap items-center gap-x-5">{actions}</div>
          ) : null}
        </header>
        <div className="mt-3 lg:mt-5">{children}</div>
      </div>
    </div>
  );
}
