/**
 * Canonical public URL of the app, used for metadataBase, sitemap, and
 * robots. Resolution order:
 *   1. NEXT_PUBLIC_APP_URL, when explicitly set (custom domain wins).
 *   2. VERCEL_PROJECT_PRODUCTION_URL — Vercel injects this automatically,
 *      so a first deploy is correct before the owner knows its URL and
 *      without a second deploy just to set NEXT_PUBLIC_APP_URL.
 *   3. VERCEL_URL — the per-deployment URL (preview deploys).
 *   4. http://localhost:3000 for local development.
 * Empty or malformed values are ignored rather than crashing `new URL()`.
 */
export function resolveAppUrl(
  source: Record<string, string | undefined> = process.env,
): string {
  const explicit = normalize(source.NEXT_PUBLIC_APP_URL, true);
  if (explicit) return explicit;
  const production = normalize(source.VERCEL_PROJECT_PRODUCTION_URL, false);
  if (production) return production;
  const deployment = normalize(source.VERCEL_URL, false);
  if (deployment) return deployment;
  return "http://localhost:3000";
}

function normalize(
  value: string | undefined,
  hasScheme: boolean,
): string | null {
  const trimmed = value?.trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin + (url.pathname === "/" ? "" : url.pathname);
  } catch {
    return null;
  }
}

export const appUrl = resolveAppUrl();
