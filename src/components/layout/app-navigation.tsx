"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  BookOpen,
  House,
  Plus,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { ModeFilterSelect } from "@/components/layout/mode-filter-select";
import {
  MarketClock,
  type ClockPreferences,
} from "@/components/layout/market-clock";
import { requestLatestTrade } from "@/hooks/use-latest-trade-request";
import { Button } from "@/components/ui/button";
import { DESKTOP_MODE } from "@/lib/trading/mode-filter";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/journal", label: "Journal" },
  { href: "/journal/calendar", label: "Calendar" },
  { href: "/trades", label: "Trades" },
  { href: "/playbook", label: "Playbook" },
  { href: "/settings", label: "Settings" },
];
/** Pages whose trades follow the mode filter. */
const FILTERED_PAGES = ["/journal", "/journal/calendar", "/trades"];

const MOBILE_TABS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/journal", label: "Home", icon: House },
  { href: "/trades/new", label: "Add", icon: Plus },
  { href: "/playbook", label: "Playbook", icon: BookOpen },
  { href: "/profile", label: "Profile", icon: UserRound },
];

function isInside(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** The most specific tab: /journal/calendar is Calendar, not Journal. */
function activeTab(pathname: string) {
  if (pathname === "/trades/new") return undefined;
  return TABS.filter(({ href }) => isInside(pathname, href))
    .toSorted((a, b) => b.href.length - a.href.length)
    .at(0)?.href;
}

export function DesktopHeader({ clock }: { clock: ClockPreferences }) {
  const pathname = usePathname();
  const mode = useSearchParams().get("mode");
  const active = activeTab(pathname);
  const withMode = (href: string) => (mode ? `${href}?mode=${mode}` : href);
  return (
    <header className="fixed inset-x-0 top-0 z-40 hidden h-(--desktop-header) grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-border bg-background px-6 lg:grid">
      <div className="flex items-center gap-4">
        <Link
          href={withMode("/journal")}
          className="text-base font-semibold tracking-[-0.01em]"
        >
          Risknote
        </Link>
        {FILTERED_PAGES.includes(pathname) ? (
          <ModeFilterSelect fallback={DESKTOP_MODE} />
        ) : null}
      </div>
      <nav aria-label="Main" className="flex gap-1">
        {TABS.map(({ href, label }) => (
          <Link
            key={href}
            href={withMode(href)}
            // The journal opens on its latest day, at the bottom.
            scroll={href !== "/journal"}
            prefetch
            aria-current={active === href ? "page" : undefined}
            className={cn(
              "flex h-10 items-center rounded-[10px] px-3 xl:px-4",
              active === href
                ? "bg-selection font-medium text-primary"
                : "text-muted hover:text-foreground",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="flex items-center justify-end gap-5">
        <MarketClock {...clock} />
        <Button asChild variant="primary" className="h-10">
          <Link href="/trades/new" prefetch>
            Add a trade
          </Link>
        </Button>
      </div>
    </header>
  );
}

export function MobileNavigation() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 grid h-[calc(var(--mobile-nav)+env(safe-area-inset-bottom))] grid-cols-4 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {MOBILE_TABS.map(({ href, label, icon: Icon }) => {
        const active = isInside(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            prefetch
            onNavigate={(event) => {
              if (href !== "/journal" || pathname !== href) return;
              event.preventDefault();
              requestLatestTrade();
            }}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 text-[13px] leading-tight",
              active ? "font-medium text-primary" : "text-muted",
            )}
          >
            <Icon aria-hidden className="size-[21px]" strokeWidth={1.6} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
