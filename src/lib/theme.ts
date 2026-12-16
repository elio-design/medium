/**
 * Global theme system (pure logic, unit-tested).
 *
 * Five named themes replace the old System/Light/Dark preference. The
 * choice is persisted in a cookie (`inkwell-theme`) so the server renders
 * `<html data-theme="…">` on the first byte — no flash of the wrong theme
 * and no inline script, so the nonce CSP is untouched. Signed-in users
 * also store it in `UserSettings.theme`; the cookie wins when present
 * (most recent choice on this device), otherwise the stored setting,
 * otherwise the Corporate default.
 *
 * Legacy values from the System/Light/Dark era are mapped on read:
 * light → corporate, dark → business, system → corporate. New writes
 * (theme API, settings) only accept the five theme ids.
 */
export const THEME_COOKIE = "inkwell-theme";
export const THEME_STORAGE_KEY = "inkwell-theme";

export const THEME_IDS = [
  "corporate",
  "business",
  "nord",
  "dracula",
  "synthwave",
] as const;

export type ThemeId = (typeof THEME_IDS)[number];
/** Back-compat alias for existing imports. */
export type ThemePreference = ThemeId;

export const DEFAULT_THEME: ThemeId = "corporate";

export interface ThemeMeta {
  id: ThemeId;
  label: string;
  description: string;
  colorScheme: "light" | "dark";
  /** Browser chrome colour (meta theme-color) for this theme. */
  themeColor: string;
  /** Palette preview swatches: [background, surface, primary, accent]. */
  swatches: [string, string, string, string];
}

export const THEMES: Record<ThemeId, ThemeMeta> = {
  corporate: {
    id: "corporate",
    label: "Corporate",
    description: "Clean and simple: white, near-black text, one green accent.",
    colorScheme: "light",
    themeColor: "#ffffff",
    swatches: ["#ffffff", "#f4f4f4", "#111111", "#146c12"],
  },
  business: {
    id: "business",
    label: "Business",
    description: "Premium charcoal with muted steel and gold accents.",
    colorScheme: "dark",
    themeColor: "#14171d",
    swatches: ["#14171d", "#1c2029", "#2f5fd0", "#d3b078"],
  },
  nord: {
    id: "nord",
    label: "Nord",
    description: "Calm Scandinavian grays and icy slate blue.",
    colorScheme: "light",
    themeColor: "#eceff4",
    swatches: ["#eceff4", "#fbfcfe", "#46648c", "#2f6f7e"],
  },
  dracula: {
    id: "dracula",
    label: "Dracula",
    description: "Bold developer dark with violet, pink, and cyan.",
    colorScheme: "dark",
    themeColor: "#282a36",
    swatches: ["#282a36", "#2f3242", "#bd93f9", "#ff79c6"],
  },
  synthwave: {
    id: "synthwave",
    label: "Synthwave",
    description: "Deep navy and purple with neon pink and cyan.",
    colorScheme: "dark",
    themeColor: "#1a1033",
    swatches: ["#1a1033", "#221544", "#ff2e88", "#00e5ff"],
  },
};

export const THEME_LIST: ThemeMeta[] = THEME_IDS.map((id) => THEMES[id]);

const LEGACY_THEMES: Record<string, ThemeId> = {
  light: "corporate",
  dark: "business",
  system: "corporate",
};

export function isThemeId(value: string | null | undefined): value is ThemeId {
  return (
    value !== null &&
    value !== undefined &&
    (THEME_IDS as readonly string[]).includes(value)
  );
}

/**
 * Parse any stored/cookie value into a theme id. Unknown or missing
 * values fall back to the Corporate default; legacy System/Light/Dark
 * values map as documented above.
 */
export function parseThemePreference(value: string | null | undefined): ThemeId {
  if (isThemeId(value)) return value;
  if (value && value in LEGACY_THEMES) return LEGACY_THEMES[value];
  return DEFAULT_THEME;
}

export function themeLabel(theme: ThemeId): string {
  return THEMES[theme].label;
}

export function themeColorScheme(theme: ThemeId): "light" | "dark" {
  return THEMES[theme].colorScheme;
}

/** Next theme in list order (keyboard cycling helper). */
export function nextThemePreference(current: ThemeId): ThemeId {
  const index = THEME_IDS.indexOf(current);
  return THEME_IDS[(index + 1) % THEME_IDS.length];
}
