import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, rateLimited } from "@/lib/api";
import { clientKey, rateLimitCheck } from "@/lib/rate-limit";
import { getDb } from "@/lib/db";
import { resolvePost } from "@/lib/post-lookup";
import { invalidatePublicContent } from "@/lib/db-content";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in to publish.");

  const limit = await rateLimitCheck(clientKey(request, "publish-post", user.id), {
    limit: 30,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds, "Too many publishes. Try again later.");

  const existing = await resolvePost(db, id);
  if (!existing) return jsonError(404, "not_found", "Story not found.");
  if (existing.authorId !== user.id) {
    return jsonError(403, "forbidden", "You can only publish your own stories.");
  }

  const post = await db.post.update({
    where: { id: existing.id },
    data: {
      status: "PUBLISHED",
      scheduledAt: null,
      publishedAt: existing.publishedAt ?? new Date(),
    },
  });
  invalidatePublicContent();
  return NextResponse.json({ post: { id: post.id, slug: post.slug, status: post.status } });
}
