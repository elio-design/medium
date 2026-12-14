import { randomBytes } from "node:crypto";

/**
 * Guest mode: a real User row (role USER, never admin) with a database
 * session, so every existing auth check and API works unchanged.
 * Guest identity is recognised by its reserved email domain — no schema
 * change needed.
 */
export const GUEST_EMAIL_DOMAIN = "guest.inkwell.invalid";
export const GUEST_SESSION_DAYS = 30;

export function isGuestEmail(email: string | null | undefined): boolean {
  return Boolean(email && email.endsWith(`@${GUEST_EMAIL_DOMAIN}`));
}

export function newGuestIdentity() {
  const suffix = randomBytes(6).toString("hex");
  return {
    username: `guest-${suffix}`,
    email: `guest-${suffix}@${GUEST_EMAIL_DOMAIN}`,
    name: "Guest",
  };
}

export function newSessionToken(): string {
  return randomBytes(32).toString("hex");
}

export function guestSessionExpiry(from = new Date()): Date {
  return new Date(from.getTime() + GUEST_SESSION_DAYS * 24 * 60 * 60 * 1000);
}

/** Auth.js database-session cookie name (see @auth/core defaultCookies). */
export function sessionCookieName(secure: boolean): string {
  return `${secure ? "__Secure-" : ""}authjs.session-token`;
}

export function isSecureRequest(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return process.env.NODE_ENV === "production";
  }
}
