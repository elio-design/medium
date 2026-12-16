import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, readJson, validationError, rateLimited } from "@/lib/api";
import { getDb } from "@/lib/db";
import { clientKey, rateLimitCheck } from "@/lib/rate-limit";
import { samplePosts } from "@/lib/sample-data";
import { spamCheck } from "@/lib/spam";
import { excerptForPost, readingMinutes, slugify } from "@/lib/utils";
import { createPostSchema } from "@/lib/validation";
import { clampLimit } from "@/lib/security";
import { invalidatePublicContent } from "@/lib/db-content";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const topic = url.searchParams.get("topic") ?? undefined;
  const limit = clampLimit(url.searchParams.get("limit"));
  const limitCheck = await rateLimitCheck(clientKey(request, "posts-read"), {
    limit: 300,
    windowMs: 60 * 1000,
  });
  if (!limitCheck.ok) {
    return rateLimited(limitCheck.retryAfterSeconds, "Too many requests. Try again later.");
  }
  const db = getDb();

  if (!db) {
    const posts = samplePosts
      .filter((p) => !topic || p.topics.some((t) => t.toLowerCase() === topic.toLowerCase()))
      .slice(0, limit)
      // List responses never carry article bodies (member-only or not).
      .map(({ body: _body, ...rest }) => rest);
    return NextResponse.json({ posts, source: "sample" });
  }

  const posts = await db.post.findMany({
    where: {
      status: "PUBLISHED",
      deletedAt: null,
      OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }],
      ...(topic
        ? { topics: { some: { topic: { slug: slugify(topic) } } } }
        : {}),
    },
    orderBy: { publishedAt: "desc" },
    take: limit,
    // Explicit card select: never leak contentText (incl. member-only
    // bodies) or internal fields through the list endpoint.
    select: {
      id: true,
      slug: true,
      title: true,
      subtitle: true,
      excerpt: true,
      memberOnly: true,
      license: true,
      status: true,
      publishedAt: true,
      readingMinutes: true,
      author: { select: { id: true, name: true, username: true, image: true } },
      publication: { select: { id: true, name: true, slug: true } },
      topics: { select: { topic: { select: { id: true, name: true, slug: true } } } },
      tags: { select: { tag: { select: { id: true, name: true, slug: true } } } },
      _count: { select: { claps: true, comments: true } },
    },
  });
  return NextResponse.json({ posts, source: "database" });
}

export async function POST(request: Request) {
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in to publish.");

  const limit = await rateLimitCheck(clientKey(request, "create-post", user.id), {
    limit: 20,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) {
    return rateLimited(limit.retryAfterSeconds, "Too many posts. Try again later.");
  }

  const parsed = createPostSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const input = parsed.data;

  const spam = spamCheck(`${input.title}\n${input.contentText}`);
  if (!spam.ok) return jsonError(422, "spam_check", spam.reason ?? "Content flagged.");

  let publicationId: string | undefined;
  if (input.publicationSlug) {
    const publication = await db.publication.findUnique({
      where: { slug: input.publicationSlug },
      include: { members: { where: { userId: user.id } } },
    });
    if (!publication) return jsonError(404, "not_found", "Publication not found.");
    const isMember =
      publication.ownerId === user.id || publication.members.length > 0;
    if (!isMember) {
      return jsonError(403, "forbidden", "You are not a member of this publication.");
    }
    publicationId = publication.id;
  }

  const baseSlug = slugify(input.title) || "untitled";
  let slug = baseSlug;
  for (let i = 2; await db.post.findUnique({ where: { slug } }); i += 1) {
    slug = `${baseSlug}-${i}`;
  }

  const scheduledAt = input.scheduledAt ? new Date(input.scheduledAt) : undefined;
  const status = scheduledAt
    ? "SCHEDULED"
    : input.publish
      ? "PUBLISHED"
      : "DRAFT";

  const post = await db.post.create({
    data: {
      slug,
      title: input.title,
      subtitle: input.subtitle || null,
      excerpt: excerptForPost(input.contentText, input.memberOnly),
      contentText: input.contentText,
      memberOnly: input.memberOnly,
      license: input.license,
      status,
      scheduledAt: scheduledAt ?? null,
      publishedAt: status === "PUBLISHED" ? new Date() : null,
      readingMinutes: readingMinutes(input.contentText),
      authorId: user.id,
      publicationId: publicationId ?? null,
      topics: {
        create: input.topics.map((name) => ({
          topic: {
            connectOrCreate: {
              where: { slug: slugify(name) },
              create: { slug: slugify(name), name },
            },
          },
        })),
      },
      tags: {
        create: input.tags.map((name) => ({
          tag: {
            connectOrCreate: {
              where: { slug: slugify(name) },
              create: { slug: slugify(name), name },
            },
          },
        })),
      },
    },
  });

  if (status === "PUBLISHED") {
    const followers = await db.userFollow.findMany({
      where: { followingId: user.id },
      select: { followerId: true },
      take: 1000,
    });
    if (followers.length > 0) {
      await db.notification.createMany({
        data: followers.map((f) => ({
          recipientId: f.followerId,
          actorId: user.id,
          type: "POST_PUBLISHED" as const,
          postId: post.id,
        })),
      });
    }
  }

  invalidatePublicContent();
  return NextResponse.json({ post: { id: post.id, slug: post.slug, status: post.status } }, { status: 201 });
}
