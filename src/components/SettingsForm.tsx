"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { DbSettings } from "@/lib/db-content";
import { parseThemePreference, type ThemeId } from "@/lib/theme";
import { applyThemePreference } from "@/lib/theme-client";
import ThemePicker from "@/components/ThemePicker";

const sampleSettings: DbSettings = {
  name: "Sample Account",
  username: "sample-account",
  email: "",
  bio: "",
  location: "",
  website: "",
  newsletterEnabled: false,
  emailNotifications: true,
  digestFrequency: "weekly",
  theme: "corporate",
  defaultLicense: "all-rights-reserved",
  profileDiscoverable: true,
};

export default function SettingsForm({
  initial,
  initialTheme,
  mode,
}: {
  initial?: DbSettings;
  /** Theme actually applied (cookie → account → Corporate), from the page. */
  initialTheme: ThemeId;
  /** "database" persists via /api/settings; "sample" is a labeled preview. */
  mode: "database" | "sample";
}) {
  const router = useRouter();
  const [values, setValues] = useState<DbSettings>(() => {
    const base = initial ?? sampleSettings;
    return { ...base, theme: initialTheme };
  });

  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  function set<K extends keyof DbSettings>(key: K, value: DbSettings[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (mode === "sample") {
      applyThemePreference(parseThemePreference(values.theme));
      setNote(
        "Sample account preview — settings persist once auth and the database are configured.",
      );
      return;
    }
    setBusy(true);
    setNote("");
    try {
      const payload = {
        name: values.name,
        username: values.username,
        bio: values.bio,
        location: values.location,
        website: values.website,
        newsletterEnabled: values.newsletterEnabled,
        emailNotifications: values.emailNotifications,
        digestFrequency: values.digestFrequency,
        theme: values.theme,
        defaultLicense: values.defaultLicense,
        profileDiscoverable: values.profileDiscoverable,
      };
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as
        | { settings?: DbSettings; error?: { message?: string } }
        | null;
      if (!res.ok) {
        setNote(data?.error?.message ?? "Could not save settings.");
        return;
      }
      if (data?.settings) {
        setValues(data.settings);
        applyThemePreference(parseThemePreference(data.settings.theme));
      }
      setNote("Settings saved.");
      router.refresh();
    } catch {
      setNote("Network error — settings were not saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="settings-form">
      <section className="settings-appearance">
        <h2>Appearance</h2>
        <p className="muted">
          Pick a theme — it applies immediately everywhere
          {mode === "database"
            ? " and is saved to your account across devices."
            : " and is saved on this device."}
        </p>
        <ThemePicker
          initial={initialTheme}
          signedIn={mode === "database"}
          value={parseThemePreference(values.theme)}
          onChange={(theme) => set("theme", theme)}
        />
      </section>
      <section>
        <h2>Account</h2>
        <label className="field-row">
          Name
          <input
            name="name"
            value={values.name}
            maxLength={80}
            required
            onChange={(e) => set("name", e.target.value)}
          />
        </label>
        <label className="field-row">
          Username
          <input
            name="username"
            value={values.username}
            maxLength={30}
            autoComplete="username"
            onChange={(e) => set("username", e.target.value)}
          />
        </label>
        <label className="field-row">
          Email
          <input
            name="email"
            type="email"
            value={values.email}
            placeholder="you@example.com"
            readOnly={mode === "database"}
            onChange={(e) => set("email", e.target.value)}
          />
        </label>
        {mode === "database" ? (
          <p className="muted">
            Email is your sign-in identity and can’t be changed here.
          </p>
        ) : null}
        <label className="field-row">
          Bio
          <textarea
            name="bio"
            rows={3}
            maxLength={500}
            placeholder="Tell readers who you are…"
            value={values.bio}
            onChange={(e) => set("bio", e.target.value)}
          />
        </label>
        <label className="field-row">
          Location
          <input
            name="location"
            value={values.location}
            maxLength={80}
            onChange={(e) => set("location", e.target.value)}
          />
        </label>
        <label className="field-row">
          Website
          <input
            name="website"
            type="url"
            value={values.website}
            maxLength={200}
            placeholder="https://example.com"
            onChange={(e) => set("website", e.target.value)}
          />
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={values.newsletterEnabled}
            onChange={(e) => set("newsletterEnabled", e.target.checked)}
          />
          Let readers subscribe to my stories by email
        </label>
      </section>
      <section>
        <h2>Notifications</h2>
        <label className="check-row">
          <input
            type="checkbox"
            checked={values.emailNotifications}
            onChange={(e) => set("emailNotifications", e.target.checked)}
          />
          Email me about responses and new followers
        </label>
        <label className="field-row">
          Digest of stories in topics I follow
          <select
            name="digestFrequency"
            value={values.digestFrequency}
            onChange={(e) => set("digestFrequency", e.target.value)}
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="never">Never</option>
          </select>
        </label>
      </section>
      <section>
        <h2>Publishing</h2>
        <label className="field-row">
          Default license
          <select
            name="defaultLicense"
            value={values.defaultLicense}
            onChange={(e) => set("defaultLicense", e.target.value)}
          >
            <option value="all-rights-reserved">All rights reserved</option>
            <option value="cc-by">CC BY</option>
            <option value="cc-by-sa">CC BY-SA</option>
            <option value="cc0">CC0 / public domain</option>
          </select>
        </label>
      </section>
      <section>
        <h2>Privacy</h2>
        <label className="check-row">
          <input
            type="checkbox"
            checked={values.profileDiscoverable}
            onChange={(e) => set("profileDiscoverable", e.target.checked)}
          />
          Make my profile discoverable in search
        </label>
        <p className="muted">
          Data export and account deletion ship with real accounts — see the
          launch checklist in the README.
        </p>
      </section>
      <div className="publish-actions">
        {note ? (
          <span className="inline-note" role="status">
            {note}
          </span>
        ) : (
          <span />
        )}
        <button type="submit" className="btn btn-green" disabled={busy}>
          Save settings
        </button>
      </div>
    </form>
  );
}
