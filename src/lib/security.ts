/**
 * Pure security helpers shared by middleware, API routes, and validation.
 * Kept dependency-free so they are unit-testable with the Node runner.
 */

/** True only for absolute http(s) URLs with a host and no credentials. */
export function isSafeHttpUrl(value: string): boolean {
  if (!value || value !== value.trim()) return false;
  // Reject whitespace/control characters anywhere (URL parsers silently
  // strip tabs/newlines, which can smuggle schemes past naive checks).
  if (/[\s\u0000-\u001f\u007f]/.test(value)) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (!url.hostname) return false;
  if (url.username || url.password) return false;
  return true;
}

/**
 * Validate a post-sign-in callback path. Only same-origin absolute paths
 * are allowed; protocol-relative (`//evil.com`), backslash, and absolute
 * URLs fall back to the default. Prevents open-redirect phishing.
 */
export function safeCallbackPath(
  value: string | null | undefined,
  fallback = "/home",
): string {
  if (!value) return fallback;
  if (value.length > 512) return fallback;
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}

/**
 * CSRF defence for cookie-authenticated mutating API routes.
 *
 * Browsers always send `Origin` on cross-origin (and same-origin POST)
 * requests, plus `Sec-Fetch-Site` on modern engines. A request is
 * rejected when either signal says it came from another site. Requests
 * with neither header (non-browser API clients, which cannot be tricked
 * into attaching a victim's cookies by a web page) are allowed; they
 * still need a valid session to do anything.
 */
export function isCrossSiteRequest(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") return true;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const originUrl = new URL(origin);
      const requestUrl = new URL(request.url);
      if (originUrl.host !== requestUrl.host) return true;
    } catch {
      return true;
    }
  }
  return false;
}

/** Clamp a user-supplied page-size parameter to a sane range. */
export function clampLimit(raw: string | null, fallback = 20, max = 50): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.min(Math.floor(parsed), max);
}
