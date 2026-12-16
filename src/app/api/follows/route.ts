import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, rateLimited, readJson, validationError } from "@/lib/api";
import { clientKey, rateLimitCheck } from "@/lib/rate-limit";
import { getDb } from "@/lib/db";
import { invalidatePublicContent } from "@/lib/db-content";
import { followSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * Follow/unfollow users, topics, and publications.
 * targetId accepts an id, username (users), or slug (topics/publications).
 */
async function handle(request: Request, follow: boolean) {
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in to follow.");

  const limit = await rateLimitCheck(clientKey(request, "follow", user.id), {
    limit: 120,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds, "Too many follow actions. Try again later.");

  const parsed = followSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const { targetType, targetId } = parsed.data;

  if (targetType === "user") {
    const target = await db.user.findFirst({
      where: { OR: [{ id: targetId }, { username: targetId }], deletedAt: null },
      select: { id: true },
    });
    if (!target) return jsonError(404, "not_found", "Author not found.");
    if (target.id === user.id) {
      return jsonError(422, "invalid_target", "You cannot follow yourself.");
    }
    if (follow) {
      const existing = await db.userFollow.findUnique({
        where: { followerId_followingId: { followerId: user.id, followingId: target.id } },
        select: { followerId: true },
      });
      if (!existing) {
        await db.userFollow.create({
          data: { followerId: user.id, followingId: target.id },
        });
        // Notify only on a genuinely new follow, so follow/unfollow
        // cycling cannot spam the target's notifications.
        await db.notification.create({
          data: { recipientId: target.id, actorId: user.id, type: "FOLLOW" },
        });
      }
    } else {
      await db.userFollow.deleteMany({
        where: { followerId: user.id, followingId: target.id },
      });
    }
  } else if (targetType === "topic") {
    const topic = await db.topic.findFirst({
      where: { OR: [{ id: targetId }, { slug: targetId }] },
      select: { id: true },
    });
    if (!topic) return jsonError(404, "not_found", "Topic not found.");
    if (follow) {
      await db.topicFollow.upsert({
        where: { userId_topicId: { userId: user.id, topicId: topic.id } },
        create: { userId: user.id, topicId: topic.id },
        update: {},
      });
    } else {
      await db.topicFollow.deleteMany({ where: { userId: user.id, topicId: topic.id } });
    }
  } else {
    const publication = await db.publication.findFirst({
      where: { OR: [{ id: targetId }, { slug: targetId }] },
      select: { id: true },
    });
    if (!publication) return jsonError(404, "not_found", "Publication not found.");
    if (follow) {
      await db.publicationFollow.upsert({
        where: {
          userId_publicationId: { userId: user.id, publicationId: publication.id },
        },
        create: { userId: user.id, publicationId: publication.id },
        update: {},
      });
    } else {
      await db.publicationFollow.deleteMany({
        where: { userId: user.id, publicationId: publication.id },
      });
    }
  }

  invalidatePublicContent();
  return NextResponse.json({ following: follow });
}

export async function POST(request: Request) {
  return handle(request, true);
}

export async function DELETE(request: Request) {
  return handle(request, false);
}
