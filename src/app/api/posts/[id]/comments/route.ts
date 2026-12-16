import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, readJson, validationError, rateLimited } from "@/lib/api";
import { getDb } from "@/lib/db";
import { resolvePost } from "@/lib/post-lookup";
import { clientKey, rateLimitCheck } from "@/lib/rate-limit";
import { sampleComments } from "@/lib/sample-data";
import { spamCheck } from "@/lib/spam";
import { commentSchema } from "@/lib/validation";
import { invalidatePublicContent } from "@/lib/db-content";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  const db = getDb();
  if (!db) return NextResponse.json({ comments: sampleComments, source: "sample" });

  const post = await resolvePost(db, id);
  if (!post) return jsonError(404, "not_found", "Story not found.");
  // Draft/scheduled stories' responses are visible only to their author.
  if (post.status !== "PUBLISHED") {
    const viewer = await getCurrentUser();
    if (viewer?.id !== post.authorId) {
      return jsonError(404, "not_found", "Story not found.");
    }
  }
  const comments = await db.comment.findMany({
    where: { postId: post.id, deletedAt: null, parentId: null },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      author: { select: { id: true, name: true, username: true, image: true } },
      replies: {
        where: { deletedAt: null },
        orderBy: { createdAt: "asc" },
        take: 100,
        include: {
          author: { select: { id: true, name: true, username: true, image: true } },
        },
      },
      _count: { select: { claps: true } },
    },
  });
  return NextResponse.json({ comments, source: "database" });
}

export async function POST(request: Request, { params }: Context) {
  const { id } = await params;
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in to respond.");

  const limit = await rateLimitCheck(clientKey(request, "comment", user.id), {
    limit: 30,
    windowMs: 10 * 60 * 1000,
  });
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds, "Too many responses. Try again later.");

  const parsed = commentSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const spam = spamCheck(parsed.data.content);
  if (!spam.ok) return jsonError(422, "spam_check", spam.reason ?? "Content flagged.");

  const post = await resolvePost(db, id);
  if (!post || post.status !== "PUBLISHED") {
    return jsonError(404, "not_found", "Story not found.");
  }

  let parentAuthorId: string | null = null;
  if (parsed.data.parentId) {
    const parent = await db.comment.findFirst({
      where: { id: parsed.data.parentId, postId: post.id, deletedAt: null },
      select: { authorId: true },
    });
    if (!parent) return jsonError(404, "not_found", "Parent response not found.");
    parentAuthorId = parent.authorId;
  }

  const comment = await db.comment.create({
    data: {
      postId: post.id,
      authorId: user.id,
      parentId: parsed.data.parentId ?? null,
      content: parsed.data.content,
    },
  });

  const recipientId = parentAuthorId ?? post.authorId;
  if (recipientId !== user.id) {
    await db.notification.create({
      data: {
        recipientId,
        actorId: user.id,
        type: parentAuthorId ? "COMMENT_REPLY" : "COMMENT",
        postId: post.id,
        commentId: comment.id,
      },
    });
  }

  invalidatePublicContent();
  return NextResponse.json({ comment }, { status: 201 });
}
