import Link from "next/link";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import SettingsForm from "@/components/SettingsForm";
import ThemePicker from "@/components/ThemePicker";
import { getCurrentUser } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getDbSettings } from "@/lib/db-content";
import { parseThemePreference, THEME_COOKIE } from "@/lib/theme";

export const metadata: Metadata = { title: "Settings" };

// Account-scoped: loads the signed-in user's rows when a DB is configured.
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const dbConfigured = getDb() !== null;
  const user = dbConfigured ? await getCurrentUser() : null;
  const settings = user ? await getDbSettings(user.id) : null;

  // Appearance lives here (not the header). Resolve the current theme the
  // same way the layout does — cookie wins, then the account setting,
  // then Corporate — so the picker opens on the theme actually applied.
  const cookieTheme = (await cookies()).get(THEME_COOKIE)?.value;
  const currentTheme = cookieTheme
    ? parseThemePreference(cookieTheme)
    : parseThemePreference(settings?.theme);

  return (
    <div className="page page-narrow">
      <h1>Settings</h1>
      <p className="page-lede">
        Appearance, account, notifications, and publishing defaults.
      </p>
      {dbConfigured && !settings ? (
        <>
          {/* Signed-out users still get the theme choice: it applies
              instantly and persists on this device via cookie/local
              storage. Signing in additionally syncs it to the account. */}
          <section className="settings-appearance">
            <h2>Appearance</h2>
            <p className="muted">
              Pick a theme — it applies immediately everywhere and is saved
              on this device. Sign in to sync it across devices.
            </p>
            <ThemePicker initial={currentTheme} signedIn={false} />
          </section>
          <div className="empty-state">
            <h2>Sign in to manage your account settings</h2>
            <p>Your profile and preferences are private to your account.</p>
            <Link href="/signin" className="btn btn-green">
              Sign in
            </Link>
          </div>
        </>
      ) : settings ? (
        <SettingsForm
          initial={settings}
          initialTheme={currentTheme}
          mode="database"
        />
      ) : (
        <>
          <p className="muted">Sample account preview — no database configured.</p>
          <SettingsForm initialTheme={currentTheme} mode="sample" />
        </>
      )}
    </div>
  );
}
