import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, readJson, validationError, rateLimited } from "@/lib/api";
import { getDb } from "@/lib/db";
import { resolvePost } from "@/lib/post-lookup";
import { clientKey, rateLimitCheck } from "@/lib/rate-limit";
import { clapSchema } from "@/lib/validation";
import { invalidatePublicContent } from "@/lib/db-content";

export const dynamic = "force-dynamic";

const MAX_CLAPS_PER_USER = 50;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in to clap.");

  const limit = await rateLimitCheck(clientKey(request, "clap", user.id), {
    limit: 120,
    windowMs: 60 * 1000,
  });
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds, "Slow down a little.");

  const parsed = clapSchema.safeParse((await readJson(request)) ?? {});
  if (!parsed.success) return validationError(parsed.error);

  const post = await resolvePost(db, id);
  if (!post || post.status !== "PUBLISHED") {
    return jsonError(404, "not_found", "Story not found.");
  }

  const existing = await db.clap.findUnique({
    where: { userId_postId: { userId: user.id, postId: post.id } },
  });
  const nextCount = Math.min(
    MAX_CLAPS_PER_USER,
    (existing?.count ?? 0) + parsed.data.count,
  );
  const clap = await db.clap.upsert({
    where: { userId_postId: { userId: user.id, postId: post.id } },
    create: { userId: user.id, postId: post.id, count: nextCount },
    update: { count: nextCount },
  });

  if (!existing && post.authorId !== user.id) {
    await db.notification.create({
      data: {
        recipientId: post.authorId,
        actorId: user.id,
        type: "CLAP",
        postId: post.id,
      },
    });
  }

  const total = await db.clap.aggregate({
    where: { postId: post.id },
    _sum: { count: true },
  });
  invalidatePublicContent();
  return NextResponse.json({ myClaps: clap.count, totalClaps: total._sum.count ?? 0 });
}
