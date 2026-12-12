"use client";

import { THEME_COOKIE, THEME_STORAGE_KEY, type ThemeId } from "./theme";

/**
 * Apply a theme immediately (no reload): set the data-theme attribute
 * the CSS tokens key off, and persist to cookie + localStorage. The
 * cookie is what the server reads on the next request, so SSR renders
 * the right theme from the first byte.
 */
export function applyThemePreference(theme: ThemeId) {
  document.documentElement.dataset.theme = theme;
  window.dispatchEvent(new CustomEvent("inkwell-theme-change", { detail: theme }));
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Private mode etc. — the cookie below still persists the choice.
  }
  document.cookie =
    `${THEME_COOKIE}=${theme}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
}

/** Persist to the signed-in account (best effort; cookie already applied). */
export function saveThemeToAccount(theme: ThemeId) {
  void fetch("/api/settings/theme", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ theme }),
  }).catch(() => undefined);
}

/** Event fired on window whenever the theme changes (settings sync). */
export const THEME_CHANGE_EVENT = "inkwell-theme-change";
