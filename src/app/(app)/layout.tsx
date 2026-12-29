import { redirect } from "next/navigation";
import {
  DesktopHeader,
  MobileNavigation,
} from "@/components/layout/app-navigation";
import { OfflineSupport } from "@/components/layout/offline-support";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { ThemeScript } from "@/components/theme/theme-script";
import { getCurrentUser, getJournalPreferences } from "@/lib/supabase/queries";
import { hasSupabaseEnv } from "@/lib/supabase/env";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!hasSupabaseEnv())
    return (
      <main className="grid min-h-screen place-items-center p-6">
        <div className="max-w-lg rounded-card border border-border p-6">
          <h1 className="font-semibold">Supabase configuration required</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Copy <code>.env.example</code> to <code>.env.local</code>, add your
            project URL and publishable key, then apply the migrations.
          </p>
        </div>
      </main>
    );
  const [user, preferences] = await Promise.all([
    getCurrentUser(),
    getJournalPreferences(),
  ]);
  if (!user) redirect("/login");
  const { theme, colorPalette, timezone, timeFormat, showSeconds } =
    preferences;
  return (
    <>
      <ThemeScript initialTheme={theme} initialPalette={colorPalette} />
      <ThemeProvider initialTheme={theme} initialPalette={colorPalette}>
        <DesktopHeader clock={{ timezone, timeFormat, showSeconds }} />
        <main className="min-w-0 pb-[calc(var(--mobile-nav)+env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)] lg:pb-0 lg:pt-(--desktop-header)">
          {children}
        </main>
        <MobileNavigation />
        <OfflineSupport />
      </ThemeProvider>
    </>
  );
}
