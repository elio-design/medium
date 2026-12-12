import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  sampleAuthors,
  samplePosts,
  samplePublication,
  sampleTopics,
} from "@/lib/sample-data";
import { searchQuerySchema } from "@/lib/validation";
import { rateLimited, validationError } from "@/lib/api";
import { clientKey, rateLimitCheck } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = searchQuerySchema.safeParse({
    q: url.searchParams.get("q") ?? "",
    type: url.searchParams.get("type") ?? "stories",
  });
  if (!parsed.success) return validationError(parsed.error);
  const limit = await rateLimitCheck(clientKey(request, "search"), {
    limit: 120,
    windowMs: 60 * 1000,
  });
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds, "Too many searches. Try again later.");
  const { q, type } = parsed.data;
  const db = getDb();

  if (!db) {
    const query = q.toLowerCase();
    const matches = (text: string) => !query || text.toLowerCase().includes(query);
    const results =
      type === "people"
        ? sampleAuthors.filter((a) => matches(a.name) || matches(a.bio))
        : type === "topics"
          ? sampleTopics.filter(matches).map((name) => ({ name, slug: name.toLowerCase() }))
          : type === "publications"
            ? matches(samplePublication.name)
              ? [samplePublication]
              : []
            : samplePosts
                .filter(
                  (p) => matches(p.title) || matches(p.subtitle) || p.tags.some(matches),
                )
                .map(({ body: _body, ...rest }) => rest);
    return NextResponse.json({ results, source: "sample" });
  }

  // Postgres contains-search for launch; move to a dedicated search index
  // (Meilisearch/Algolia/pg_trgm) when volume demands it.
  const contains = { contains: q, mode: "insensitive" as const };
  const results =
    type === "people"
      ? await db.user.findMany({
          where: {
            deletedAt: null,
            username: { not: null },
            AND: [
              { OR: [{ settings: null }, { settings: { profileDiscoverable: true } }] },
              { OR: [{ name: contains }, { username: contains }] },
            ],
          },
          select: { id: true, name: true, username: true, image: true },
          take: 20,
        })
      : type === "topics"
        ? await db.topic.findMany({
            where: { name: contains },
            select: { id: true, name: true, slug: true, description: true },
            take: 20,
          })
        : type === "publications"
          ? await db.publication.findMany({
              where: { OR: [{ name: contains }, { description: contains }] },
              select: { id: true, name: true, slug: true, description: true },
              take: 20,
            })
          : await db.post.findMany({
              where: {
                status: "PUBLISHED",
                deletedAt: null,
                AND: [{ OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }] }],
                OR: [
                  { title: contains },
                  { subtitle: contains },
                  { contentText: contains },
                ],
              },
              orderBy: { publishedAt: "desc" },
              take: 20,
              // Card fields only: search matches content but must not
              // return it (member-only bodies included).
              select: {
                id: true,
                slug: true,
                title: true,
                subtitle: true,
                excerpt: true,
                memberOnly: true,
                publishedAt: true,
                readingMinutes: true,
                author: { select: { id: true, name: true, username: true, image: true } },
              },
            });

  return NextResponse.json({ results, source: "database" });
}
