"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Home,
  Library,
  List,
  LogOut,
  Plus,
  Settings,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type NavigationItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  soon?: boolean;
};
const links: NavigationItem[] = [
  { href: "/journal", label: "Journal", icon: BookOpen },
  { href: "/journal/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/trades", label: "Trades", icon: List },
  { href: "/statistics", label: "Statistics", icon: BarChart3, soon: true },
  { href: "/playbook", label: "Playbook", icon: Library },
  { href: "/settings", label: "Settings", icon: Settings },
];
function isActive(pathname: string, href: string) {
  return (
    pathname === href || (href !== "/journal" && pathname.startsWith(href))
  );
}
function SoonBadge() {
  return (
    <span className="ml-auto rounded-md border border-primary/10 bg-primary/5 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-primary/80">
      SOON
    </span>
  );
}
function Brand() {
  return (
    <Link href="/journal" prefetch className="group flex items-center gap-3">
      <span className="grid h-9 w-9 place-items-center rounded-[0.7rem] border border-primary/20 bg-gradient-to-br from-primary/20 to-primary/5 font-mono text-base font-bold text-primary shadow-[0_10px_25px_-16px_var(--primary)] transition group-hover:border-primary/35">
        R
      </span>
      <span className="text-lg font-semibold tracking-tight">Risknote</span>
    </Link>
  );
}
function Navigation({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="grid gap-1.5">
      {links.map(({ href, label, icon: Icon, soon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={soon ? "#" : href}
            onClick={soon ? undefined : onNavigate}
            aria-current={active ? "page" : undefined}
            aria-disabled={soon}
            prefetch={!soon}
            className={cn(
              "relative flex min-h-11 items-center gap-3 rounded-lg border border-transparent px-3 text-base text-muted transition hover:border-primary/5 hover:bg-primary/[0.035] hover:text-foreground",
              active &&
                "border-primary/10 bg-gradient-to-r from-primary/10 to-primary/[0.025] text-primary before:absolute before:inset-y-2.5 before:left-0 before:w-0.5 before:rounded-full before:bg-primary",
              soon && "pointer-events-none",
            )}
          >
            <Icon
              className={cn("h-5 w-5 shrink-0", active && "text-primary")}
            />
            {label}
            {soon ? <SoonBadge /> : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppSidebar({ email }: { email?: string }) {
  const pathname = usePathname();
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-primary/10 bg-gradient-to-b from-primary/[0.045] via-background to-background p-4 lg:flex lg:flex-col">
        <div className="mb-8 px-2">
          <Brand />
        </div>
        <Button asChild variant="primary" className="mb-7 w-full">
          <Link href="/trades/new" prefetch>
            <Plus className="h-5 w-5" />
            Add a trade
          </Link>
        </Button>
        <Navigation pathname={pathname} />
        <Account email={email} />
      </aside>
      <header className="fixed inset-x-0 top-0 z-50 flex h-14 items-center border-b border-primary/10 bg-background/88 px-4 backdrop-blur-xl lg:hidden">
        <Brand />
      </header>
      <MobileNavigation pathname={pathname} />
    </>
  );
}

const mobileLinks: (NavigationItem & { primary?: boolean })[] = [
  { href: "/journal", label: "Home", icon: Home },
  { href: "/trades/new", label: "Add", icon: Plus, primary: true },
  { href: "/playbook", label: "Playbook", icon: Library },
  { href: "/profile", label: "Profile", icon: UserRound },
];

function MobileNavigation({ pathname }: { pathname: string }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-primary/10 bg-background/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <nav
        aria-label="Mobile navigation"
        className="mx-auto grid h-16 max-w-lg grid-cols-4"
      >
        {mobileLinks.map(({ href, label, icon: Icon, primary }) => {
          const active =
            href === "/journal"
              ? pathname.startsWith("/journal")
              : href === "/trades/new"
                ? pathname === href
                : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              prefetch
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted transition",
                active && "text-primary",
              )}
            >
              <span
                className={cn(
                  "grid h-8 w-10 place-items-center rounded-xl",
                  active && !primary && "bg-primary/10",
                  primary &&
                    "h-11 w-11 -translate-y-1 rounded-full border border-primary bg-primary text-white shadow-[0_8px_24px_-10px_var(--primary)]",
                )}
              >
                <Icon className={cn("h-5 w-5", primary && "h-6 w-6")} />
              </span>
              <span className={cn(primary && "-mt-1")}>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
function Account({ email }: { email?: string }) {
  return (
    <div className="mt-auto border-t border-border pt-4">
      <div className="mb-3 truncate px-2 text-sm text-muted">{email}</div>
      <form action={signOut}>
        <Button
          variant="ghost"
          className="w-full cursor-pointer justify-start text-sm"
        >
          <LogOut className="h-5 w-5" />
          Sign out
        </Button>
      </form>
    </div>
  );
}
