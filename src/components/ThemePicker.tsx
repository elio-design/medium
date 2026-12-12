"use client";

import { useEffect, useState } from "react";
import { THEME_LIST, type ThemeId } from "@/lib/theme";
import {
  applyThemePreference,
  saveThemeToAccount,
  THEME_CHANGE_EVENT,
} from "@/lib/theme-client";

/**
 * Settings → Appearance theme picker: the single place theme selection
 * lives. Radio-card previews for all five themes; selecting applies
 * instantly (data-theme + cookie/localStorage) and, when signed in,
 * persists to the account so it follows across devices.
 *
 * Controlled when `value`/`onChange` are given (settings form, so the
 * form payload stays in sync); uncontrolled otherwise (signed-out
 * settings, where the choice still applies and persists on-device).
 */
export default function ThemePicker({
  initial,
  signedIn,
  value,
  onChange,
}: {
  initial: ThemeId;
  signedIn: boolean;
  value?: ThemeId;
  onChange?: (theme: ThemeId) => void;
}) {
  const [internal, setInternal] = useState<ThemeId>(initial);
  const theme = value ?? internal;

  // Stay in sync if the theme changes elsewhere (e.g. another tab's
  // settings form dispatching the change event).
  useEffect(() => {
    function onThemeChange(event: Event) {
      const next = (event as CustomEvent<ThemeId>).detail;
      if (next) {
        setInternal(next);
        onChange?.(next);
      }
    }
    window.addEventListener(THEME_CHANGE_EVENT, onThemeChange);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, onThemeChange);
    // onChange is a stable setState wrapper from the parent form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function select(next: ThemeId) {
    setInternal(next);
    onChange?.(next);
    applyThemePreference(next);
    if (signedIn) saveThemeToAccount(next);
  }

  return (
    <fieldset className="theme-picker">
      <legend className="sr-only">Theme</legend>
      <div className="theme-picker-grid" role="radiogroup" aria-label="Theme">
        {THEME_LIST.map((meta) => {
          const selected = theme === meta.id;
          return (
            <label
              key={meta.id}
              className={`theme-option${selected ? " theme-option-selected" : ""}`}
            >
              <input
                type="radio"
                name="theme"
                value={meta.id}
                checked={selected}
                onChange={() => select(meta.id)}
              />
              <span className="theme-swatches" aria-hidden="true">
                {meta.swatches.map((color) => (
                  <span
                    key={color}
                    className="theme-swatch"
                    style={{ background: color }}
                  />
                ))}
              </span>
              <span className="theme-option-name">
                {meta.label}
                {selected ? (
                  <span className="theme-option-check" aria-hidden="true">
                    {" "}
                    ✓
                  </span>
                ) : null}
              </span>
              <span className="theme-option-desc">{meta.description}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
