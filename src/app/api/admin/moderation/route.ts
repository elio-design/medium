import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, readJson, validationError, rateLimited } from "@/lib/api";
import { getDb } from "@/lib/db";
import { getModerationQueue, isAdminRole, performModerationAction } from "@/lib/moderation";
import { clientKey, rateLimitCheck } from "@/lib/rate-limit";
import { moderationActionSchema, moderationQuerySchema } from "@/lib/validation";
import { invalidatePublicContent } from "@/lib/db-content";

export const dynamic = "force-dynamic";

/**
 * Admin-only moderation queue + actions. Authorization is checked
 * server-side against the role on the database user row on every
 * request; non-admins get 403 and no report data, signed-out 401.
 */
async function requireAdmin() {
  const db = getDb();
  if (!db) return { error: databaseNotConfigured() };
  const user = await getCurrentUser();
  if (!user) {
    return { error: jsonError(401, "unauthorized", "Sign in to moderate.") };
  }
  if (!isAdminRole(user.role)) {
    return { error: jsonError(403, "forbidden", "Admin access required.") };
  }
  return { user };
}

export async function GET(request: Request) {
  const { user, error } = await requireAdmin();
  if (error || !user) return error;

  const limit = await rateLimitCheck(clientKey(request, "moderation-read", user.id), {
    limit: 120,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds, "Too many requests. Try again later.");

  const url = new URL(request.url);
  const parsed = moderationQuerySchema.safeParse({
    status: url.searchParams.get("status") ?? undefined,
    type: url.searchParams.get("type") ?? undefined,
  });
  if (!parsed.success) return validationError(parsed.error);

  const queue = await getModerationQueue(parsed.data);
  if (!queue) return databaseNotConfigured();
  return NextResponse.json(queue);
}

export async function POST(request: Request) {
  const { user, error } = await requireAdmin();
  if (error || !user) return error;

  const limit = await rateLimitCheck(clientKey(request, "moderation-action", user.id), {
    limit: 60,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds, "Too many moderation actions. Try again later.");

  const parsed = moderationActionSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);

  const result = await performModerationAction(
    user,
    parsed.data.reportId,
    parsed.data.action,
  );
  if (!result.ok) return jsonError(result.status, result.code, result.message);
  invalidatePublicContent();
  return NextResponse.json({
    report: { id: result.reportId, status: result.status },
    changed: result.changed,
  });
}
