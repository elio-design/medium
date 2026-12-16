import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, rateLimited, readJson, validationError } from "@/lib/api";
import { clientKey, rateLimitCheck } from "@/lib/rate-limit";
import { spamCheck } from "@/lib/spam";
import { getDb } from "@/lib/db";
import { resolvePost } from "@/lib/post-lookup";
import { postBySlug } from "@/lib/sample-data";
import { excerptForPost, previewText, readingMinutes } from "@/lib/utils";
import { updatePostSchema } from "@/lib/validation";
import { invalidatePublicContent } from "@/lib/db-content";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  const db = getDb();
  if (!db) {
    const post = postBySlug(id);
    if (!post) return jsonError(404, "not_found", "Story not found.");
    // Member-only previews expose the same two paragraphs as the page.
    const visible = post.memberOnly ? { ...post, body: post.body.slice(0, 2) } : post;
    return NextResponse.json({ post: visible, source: "sample" });
  }
  const post = await db.post.findFirst({
    where: { OR: [{ id }, { slug: id }], deletedAt: null },
    select: {
      id: true,
      slug: true,
      title: true,
      subtitle: true,
      excerpt: true,
      contentText: true,
      memberOnly: true,
      license: true,
      status: true,
      publishedAt: true,
      readingMinutes: true,
      authorId: true,
      author: { select: { id: true, name: true, username: true, image: true } },
      publication: { select: { id: true, name: true, slug: true } },
      topics: { select: { topic: { select: { id: true, name: true, slug: true } } } },
      tags: { select: { tag: { select: { id: true, name: true, slug: true } } } },
      _count: { select: { claps: true, comments: true } },
    },
  });
  if (
    !post ||
    post.status !== "PUBLISHED" ||
    (post.publishedAt && post.publishedAt.getTime() > Date.now())
  ) {
    return jsonError(404, "not_found", "Story not found.");
  }
  // Paywall enforcement at the API layer, not just in the page: only the
  // author (memberships are flagged off) receives a member-only body.
  const viewer = post.memberOnly ? await getCurrentUser() : null;
  const { authorId: _authorId, contentText, ...rest } = post;
  const visible =
    post.memberOnly && viewer?.id !== post.authorId
      ? {
          ...rest,
          excerpt: excerptForPost(contentText, true),
          contentText: previewText(contentText),
        }
      : { ...rest, contentText };
  return NextResponse.json({ post: visible, source: "database" });
}

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in to edit stories.");

  const limit = await rateLimitCheck(clientKey(request, "update-post", user.id), {
    limit: 60,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds, "Too many updates. Try again later.");

  const existing = await resolvePost(db, id);
  if (!existing) return jsonError(404, "not_found", "Story not found.");
  if (existing.authorId !== user.id) {
    return jsonError(403, "forbidden", "You can only edit your own stories.");
  }

  const parsed = updatePostSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const input = parsed.data;

  if (input.title !== undefined || input.contentText !== undefined) {
    const spam = spamCheck(`${input.title ?? ""}\n${input.contentText ?? ""}`);
    if (!spam.ok) return jsonError(422, "spam_check", spam.reason ?? "Content flagged.");
  }

  const post = await db.post.update({
    where: { id: existing.id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.subtitle !== undefined ? { subtitle: input.subtitle || null } : {}),
      ...(input.contentText !== undefined
        ? {
            contentText: input.contentText,
            excerpt: excerptForPost(
              input.contentText,
              input.memberOnly ?? existing.memberOnly,
            ),
            readingMinutes: readingMinutes(input.contentText),
          }
        : input.memberOnly !== undefined
          ? {
              // Toggling member-only must also re-derive the excerpt so
              // a previously public excerpt cannot leak paid content.
              excerpt: excerptForPost(existing.contentText, input.memberOnly),
            }
          : {}),
      ...(input.memberOnly !== undefined ? { memberOnly: input.memberOnly } : {}),
      ...(input.license !== undefined ? { license: input.license } : {}),
      ...(input.status !== undefined
        ? {
            status: input.status,
            publishedAt:
              input.status === "PUBLISHED" && !existing.publishedAt
                ? new Date()
                : existing.publishedAt,
          }
        : {}),
      ...(input.scheduledAt !== undefined
        ? { scheduledAt: new Date(input.scheduledAt), status: "SCHEDULED" as const }
        : {}),
    },
  });
  invalidatePublicContent();
  return NextResponse.json({
    post: { id: post.id, slug: post.slug, status: post.status },
  });
}

export async function DELETE(request: Request, { params }: Context) {
  const { id } = await params;
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in to delete stories.");

  const limit = await rateLimitCheck(clientKey(request, "delete-post", user.id), {
    limit: 30,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds, "Too many deletions. Try again later.");

  const existing = await resolvePost(db, id);
  if (!existing) return jsonError(404, "not_found", "Story not found.");
  if (existing.authorId !== user.id) {
    return jsonError(403, "forbidden", "You can only delete your own stories.");
  }
  await db.post.update({
    where: { id: existing.id },
    data: { deletedAt: new Date(), status: "ARCHIVED" },
  });
  invalidatePublicContent();
  return NextResponse.json({ ok: true });
}
