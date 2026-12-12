import { NextResponse, type NextRequest } from "next/server";
import { isCrossSiteRequest } from "@/lib/security";

/**
 * Middleware responsibilities:
 * 1. Nonce-based Content-Security-Policy on every HTML/API response.
 *    Next.js picks the nonce up from the CSP request header and stamps
 *    it onto its inline bootstrap scripts, so `script-src` needs no
 *    'unsafe-inline' in production. `style-src` keeps 'unsafe-inline'
 *    because cover artwork and a few components use style attributes;
 *    inline styles cannot execute script.
 * 2. CSRF origin check on mutating API routes (Auth.js routes excluded:
 *    they run their own CSRF-token flow and OAuth callbacks).
 * 3. Optional route protection (NEXT_PUBLIC_REQUIRE_AUTH=true in
 *    production once Auth.js providers are configured).
 */
const PROTECTED = ["/write", "/library", "/notifications", "/settings", "/admin"];
const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function contentSecurityPolicy(nonce: string): string {
  const isDev = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    // strict-dynamic lets nonce'd Next.js chunks load their children.
    // 'unsafe-eval' is development-only (React Fast Refresh).
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    // https: covers OAuth provider avatar images; no upload surface yet.
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");

  // CSRF: reject cross-site mutations before they reach a route handler.
  if (
    isApi &&
    !pathname.startsWith("/api/auth/") &&
    MUTATING.has(request.method) &&
    isCrossSiteRequest(request)
  ) {
    return NextResponse.json(
      { error: { code: "cross_site_forbidden", message: "Cross-site requests are not allowed." } },
      { status: 403 },
    );
  }

  if (
    process.env.NEXT_PUBLIC_REQUIRE_AUTH === "true" &&
    PROTECTED.some((prefix) => pathname.startsWith(prefix))
  ) {
    const hasSession =
      request.cookies.has("authjs.session-token") ||
      request.cookies.has("__Secure-authjs.session-token");
    if (!hasSession) {
      const url = request.nextUrl.clone();
      url.pathname = "/signin";
      url.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(url);
    }
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = contentSecurityPolicy(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  if (isApi) {
    // Authenticated/personalised API payloads must never be cached by
    // shared caches or the browser's back-forward cache.
    response.headers.set("Cache-Control", "no-store");
  }
  return response;
}

export const config = {
  matcher: [
    /*
     * All routes except static assets and image optimisation, which do
     * not need a CSP nonce (next.config.ts headers still apply there).
     */
    "/((?!_next/static|_next/image|favicon.ico|icon.svg).*)",
  ],
};
