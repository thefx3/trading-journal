import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const WIDTHS = { full: "", narrow: "max-w-[960px]" };

export const BACK_LINK =
  "-ml-1.5 flex h-11 w-fit items-center gap-1 text-muted hover:text-foreground";

/**
 * The title line of every screen, 44 px high. Everything sits on the baseline
 * of the title, which never moves from one page to another: the parent only
 * adds the page margins, `px-5 pt-4` and `lg:px-10 lg:pt-6`.
 */
export function PageHeader({
  title,
  titleClassName,
  meta,
  actions,
}: {
  title: string;
  titleClassName?: string;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  // The negative margins absorb what the baseline pushes below the line.
  return (
    <header className="flex min-h-11 flex-wrap items-baseline justify-between gap-x-5">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3.5">
        <h1
          className={cn(
            "py-[7px] text-2xl font-semibold leading-[30px] tracking-[-0.03em] lg:py-[5px] lg:text-[28px] lg:leading-[34px]",
            titleClassName,
          )}
        >
          {title}
        </h1>
        {meta ? <div className="-mb-1.5 text-muted">{meta}</div> : null}
      </div>
      {actions ? (
        <div className="-mb-1.5 flex flex-wrap items-baseline gap-x-5">
          {actions}
        </div>
      ) : null}
    </header>
  );
}

/** Margins and title shared by every page except the journal. */
export function Page({
  title,
  titleClassName,
  meta,
  back,
  actions,
  width = "full",
  className,
  children,
}: {
  title: string;
  titleClassName?: string;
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
            className={BACK_LINK}
          >
            <ChevronLeft aria-hidden className="size-4" />
            {back.label}
          </Link>
        ) : null}
        <PageHeader
          title={title}
          titleClassName={titleClassName}
          meta={meta}
          actions={actions}
        />
        <div className="mt-3 lg:mt-5">{children}</div>
      </div>
    </div>
  );
}
