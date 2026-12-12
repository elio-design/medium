import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, rateLimited } from "@/lib/api";
import { clientKey, rateLimitCheck } from "@/lib/rate-limit";
import { getDb } from "@/lib/db";
import { resolvePost } from "@/lib/post-lookup";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

/** POST toggles the bookmark; DELETE always removes it. */
export async function POST(request: Request, { params }: Context) {
  const { id } = await params;
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in to save stories.");

  const limit = await rateLimitCheck(clientKey(request, "bookmark", user.id), {
    limit: 120,
    windowMs: 60 * 1000,
  });
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds, "Slow down a little.");

  const post = await resolvePost(db, id);
  if (!post || (post.status !== "PUBLISHED" && post.authorId !== user.id)) {
    return jsonError(404, "not_found", "Story not found.");
  }

  const existing = await db.bookmark.findUnique({
    where: { userId_postId: { userId: user.id, postId: post.id } },
  });
  if (existing) {
    await db.bookmark.delete({ where: { id: existing.id } });
    return NextResponse.json({ bookmarked: false });
  }
  await db.bookmark.create({ data: { userId: user.id, postId: post.id } });
  return NextResponse.json({ bookmarked: true });
}

export async function DELETE(request: Request, { params }: Context) {
  const { id } = await params;
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in to save stories.");

  const post = await resolvePost(db, id);
  if (!post) return jsonError(404, "not_found", "Story not found.");
  await db.bookmark.deleteMany({ where: { userId: user.id, postId: post.id } });
  return NextResponse.json({ bookmarked: false });
}
