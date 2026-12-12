import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, readJson, validationError, rateLimited } from "@/lib/api";
import { getDb } from "@/lib/db";
import { clientKey, rateLimitCheck } from "@/lib/rate-limit";
import { reportSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in to report content.");

  const limit = await rateLimitCheck(clientKey(request, "report", user.id), {
    limit: 20,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds, "Too many reports. Try again later.");

  const parsed = reportSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const { targetType, targetId } = parsed.data;

  // The reported target must exist (ids or slugs for posts/publications,
  // id or username for users, id for comments); otherwise the moderation
  // queue fills with unactionable rows.
  const targetExists =
    targetType === "POST"
      ? await db.post.findFirst({
          where: { OR: [{ id: targetId }, { slug: targetId }], deletedAt: null },
          select: { id: true },
        })
      : targetType === "COMMENT"
        ? await db.comment.findFirst({
            where: { id: targetId, deletedAt: null },
            select: { id: true },
          })
        : targetType === "USER"
          ? await db.user.findFirst({
              where: { OR: [{ id: targetId }, { username: targetId }], deletedAt: null },
              select: { id: true },
            })
          : await db.publication.findFirst({
              where: { OR: [{ id: targetId }, { slug: targetId }] },
              select: { id: true },
            });
  if (!targetExists) return jsonError(404, "not_found", "Reported content not found.");

  // One open report per reporter/target: repeats return the existing row
  // instead of flooding the queue.
  const existing = await db.report.findFirst({
    where: {
      reporterId: user.id,
      targetType,
      targetId,
      status: { in: ["OPEN", "REVIEWING"] },
    },
    select: { id: true, status: true },
  });
  if (existing) {
    return NextResponse.json({ report: existing, duplicate: true }, { status: 200 });
  }

  const report = await db.report.create({
    data: {
      reporterId: user.id,
      targetType: parsed.data.targetType,
      targetId: parsed.data.targetId,
      reason: parsed.data.reason,
      details: parsed.data.details ?? null,
    },
  });
  return NextResponse.json({ report: { id: report.id, status: report.status } }, { status: 201 });
}
