import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-guard";
import { isCrossSiteRequest } from "@/lib/security";
import { clientKey, rateLimitCheck } from "@/lib/rate-limit";
import {
  guestSessionExpiry,
  isGuestEmail,
  isSecureRequest,
  newGuestIdentity,
  newSessionToken,
  sessionCookieName,
  GUEST_SESSION_DAYS,
} from "@/lib/guest";

/**
 * Guest mode entry/exit.
 *
 * POST creates (or reuses) a guest User row + Auth.js database session
 * and sets the standard Auth.js session cookie, so auth() and every
 * existing API treat the guest as a normal signed-in USER. Role is
 * always USER — guests can never reach admin moderation.
 *
 * This route lives under /api/auth/, which middleware exempts from its
 * CSRF check, so it runs the same origin check itself.
 *
 * Sample mode (no database): sets a preview cookie only; browsing and
 * labeled sample content work, writes keep failing closed as before.
 */
const PREVIEW_COOKIE = "inkwell-guest-preview";

function setSessionCookie(
  response: NextResponse,
  request: Request,
  token: string,
) {
  const secure = isSecureRequest(request);
  response.cookies.set(sessionCookieName(secure), token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure,
    maxAge: GUEST_SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function POST(request: Request) {
  if (isCrossSiteRequest(request)) {
    return NextResponse.json(
      { error: { code: "cross_site_forbidden", message: "Cross-site requests are not allowed." } },
      { status: 403 },
    );
  }
  const limit = await rateLimitCheck(clientKey(request, "guest-entry"), {
    limit: 10,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: { code: "rate_limited", message: "Too many guest sessions. Try again later." } },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const db = getDb();
  if (!db) {
    const response = NextResponse.json({ ok: true, mode: "preview" });
    response.cookies.set(PREVIEW_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: isSecureRequest(request),
      maxAge: GUEST_SESSION_DAYS * 24 * 60 * 60,
    });
    return response;
  }

  // Already signed in (real account or existing guest): keep identity.
  const current = await getCurrentUser();
  if (current) {
    return NextResponse.json({
      ok: true,
      mode: isGuestEmail(current.email) ? "guest" : "account",
      username: undefined,
    });
  }

  const identity = newGuestIdentity();
  const user = await db.user.create({
    data: {
      ...identity,
      role: "USER",
      profile: { create: { bio: "Exploring Inkwell as a guest." } },
      settings: { create: { theme: "corporate" } },
    },
    select: { id: true, username: true },
  });
  const token = newSessionToken();
  await db.session.create({
    data: { sessionToken: token, userId: user.id, expires: guestSessionExpiry() },
  });

  const response = NextResponse.json({ ok: true, mode: "guest", username: user.username });
  setSessionCookie(response, request, token);
  return response;
}

/** Exit guest mode: revoke the guest session and clear cookies. */
export async function DELETE(request: Request) {
  if (isCrossSiteRequest(request)) {
    return NextResponse.json(
      { error: { code: "cross_site_forbidden", message: "Cross-site requests are not allowed." } },
      { status: 403 },
    );
  }
  const db = getDb();
  const jar = await cookies();
  const token =
    jar.get(sessionCookieName(true))?.value ??
    jar.get(sessionCookieName(false))?.value;
  if (db && token) {
    // Only ever revoke guest sessions here — a real account session is
    // ended through Auth.js sign-out, not this endpoint.
    const session = await db.session.findUnique({
      where: { sessionToken: token },
      select: { id: true, user: { select: { email: true } } },
    });
    if (session && isGuestEmail(session.user.email)) {
      await db.session.delete({ where: { id: session.id } });
    }
  }
  const response = NextResponse.json({ ok: true });
  for (const name of [sessionCookieName(true), sessionCookieName(false), PREVIEW_COOKIE]) {
    response.cookies.set(name, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  }
  return response;
}
