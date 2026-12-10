import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/layout/app-sidebar";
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
        <div className="surface max-w-lg p-6">
          <h1 className="font-semibold text-amber-600">
            Supabase configuration required
          </h1>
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
  return (
    <>
      <ThemeScript
        initialTheme={preferences.theme}
        initialPalette={preferences.colorPalette}
      />
      <ThemeProvider
        initialTheme={preferences.theme}
        initialPalette={preferences.colorPalette}
      >
        <div className="min-h-screen bg-background">
          <AppSidebar email={user.email} />
          <main className="min-h-screen min-w-0 px-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-16 sm:px-5 lg:ml-60 lg:px-7 lg:py-8 2xl:px-10">
            {children}
          </main>
        </div>
      </ThemeProvider>
    </>
  );
}
