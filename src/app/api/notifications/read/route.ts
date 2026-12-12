import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, readJson, validationError, rateLimited } from "@/lib/api";
import { getDb } from "@/lib/db";
import { clientKey, rateLimitCheck } from "@/lib/rate-limit";
import { markNotificationsReadSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * Mark the signed-in user's notifications as read, either by id list or all.
 * The recipient filter means another user's notifications can never be
 * touched through this route.
 */
export async function POST(request: Request) {
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in to manage notifications.");

  const limit = await rateLimitCheck(clientKey(request, "notifications-read", user.id), {
    limit: 60,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds, "Too many requests. Try again later.");

  const parsed = markNotificationsReadSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);

  const result = await db.notification.updateMany({
    where: {
      recipientId: user.id,
      readAt: null,
      ...(parsed.data.all ? {} : { id: { in: parsed.data.ids } }),
    },
    data: { readAt: new Date() },
  });
  const unreadCount = await db.notification.count({
    where: { recipientId: user.id, readAt: null },
  });
  return NextResponse.json({ updated: result.count, unreadCount });
}
