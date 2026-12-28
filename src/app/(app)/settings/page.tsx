import { signOut } from "@/app/actions/auth";
import { Page } from "@/components/layout/page";
import { AppearancePreferences } from "@/components/settings/appearance-preferences";
import { ClockPreferencesForm } from "@/components/settings/clock-preferences-form";
import { ImageContextsForm } from "@/components/settings/image-contexts-form";
import { PasswordForm } from "@/components/settings/password-form";
import { ProfilePreferences } from "@/components/settings/profile-preferences";
import { SettingsSection } from "@/components/settings/settings-section";
import { StorageUsage } from "@/components/settings/storage-usage";
import { Button } from "@/components/ui/button";
import { Row } from "@/components/ui/field";
import {
  getImageContexts,
  getJournalPreferences,
} from "@/lib/supabase/queries";
import { createClient } from "@/lib/supabase/server";

const DEFAULT_STORAGE_QUOTA_BYTES = 1_000_000_000;

export default async function SettingsPage() {
  const supabase = await createClient();
  const [
    {
      data: { user },
    },
    { data: profile },
    preferences,
    usageResult,
    imageCountResult,
    tradeCountResult,
    imageContexts,
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("profiles").select("display_name").maybeSingle(),
    getJournalPreferences(),
    supabase.rpc("get_trade_chart_storage_usage"),
    supabase.from("trade_images").select("id", { count: "exact", head: true }),
    supabase.from("trades").select("id", { count: "exact", head: true }),
    getImageContexts(),
  ]);
  const configuredQuota = Number(process.env.STORAGE_QUOTA_BYTES);
  const quotaBytes =
    Number.isFinite(configuredQuota) && configuredQuota > 0
      ? configuredQuota
      : DEFAULT_STORAGE_QUOTA_BYTES;
  const usedBytes = usageResult.error ? null : Number(usageResult.data ?? 0);

  return (
    <Page title="Settings" width="narrow">
      <SettingsSection
        title="Appearance"
        description="The accent marks what is selected."
      >
        <AppearancePreferences />
      </SettingsSection>
      <SettingsSection
        title="Market clock"
        description="The clock beside Add a trade."
      >
        <ClockPreferencesForm
          initial={{
            timezone: preferences.timezone,
            timeFormat: preferences.timeFormat,
            showSeconds: preferences.showSeconds,
          }}
        />
      </SettingsSection>
      <SettingsSection
        title="Chart contexts"
        description="Rename, order or archive the categories of your charts. Archived contexts stay on existing trades."
      >
        <ImageContextsForm initial={imageContexts} />
      </SettingsSection>
      <SettingsSection
        title="Chart storage"
        description="The space used by your charts."
      >
        <StorageUsage
          usedBytes={usedBytes}
          quotaBytes={quotaBytes}
          imageCount={imageCountResult.count ?? 0}
          tradeCount={tradeCountResult.count ?? 0}
        />
      </SettingsSection>
      <SettingsSection
        title="Profile"
        description="Your account and the profile grid."
      >
        <Row label="Email" divided>
          <span className="truncate">{user?.email}</span>
        </Row>
        <Row label="Display name" divided>
          <span className="truncate">{profile?.display_name || "Not set"}</span>
        </Row>
        <ProfilePreferences initialCompact={preferences.compactProfile} />
        <PasswordForm />
        <form action={signOut} className="mt-4 border-t border-border pt-2">
          <Button variant="destructive">Sign out</Button>
        </form>
      </SettingsSection>
    </Page>
  );
}
