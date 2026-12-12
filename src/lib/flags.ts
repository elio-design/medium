function flag(name: string, fallback: boolean) {
  const value = process.env[name];
  if (value === undefined || value === "") return fallback;
  return value.toLowerCase() === "true";
}

/** Feature flags. Payments stay off for the free launch. */
export const flags = {
  payments: flag("FEATURE_PAYMENTS", false),
  publications: flag("FEATURE_PUBLICATIONS", true),
  highlights: flag("FEATURE_HIGHLIGHTS", true),
  newsletters: flag("FEATURE_NEWSLETTERS", false),
};
