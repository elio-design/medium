import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";
import { sampleAuthors, samplePosts, sampleTopics } from "@/lib/sample-data";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const root: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/home`, changeFrequency: "hourly", priority: 0.9 },
  ];
  const db = getDb();
  if (!db) {
    return [
      ...root,
      ...samplePosts.map((post) => ({
        url: `${base}/article/${post.slug}`,
        lastModified: post.publishedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
      ...sampleAuthors.map((author) => ({
        url: `${base}/author/${author.username}`,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      })),
      ...sampleTopics.map((topic) => ({
        url: `${base}/topic/${slugify(topic)}`,
        changeFrequency: "daily" as const,
        priority: 0.5,
      })),
    ];
  }
  const [posts, authors, topics, publications] = await Promise.all([
    db.post.findMany({
      where: {
        status: "PUBLISHED",
        deletedAt: null,
        OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }],
      },
      orderBy: { publishedAt: "desc" },
      take: 1000,
      select: { slug: true, publishedAt: true, updatedAt: true },
    }),
    db.user.findMany({
      where: { deletedAt: null, username: { not: null } },
      take: 1000,
      select: { username: true, updatedAt: true },
    }),
    db.topic.findMany({ take: 500, select: { slug: true } }),
    db.publication.findMany({ take: 500, select: { slug: true, updatedAt: true } }),
  ]);
  return [
    ...root,
    ...posts.map((post) => ({
      url: `${base}/article/${post.slug}`,
      lastModified: post.publishedAt ?? post.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...authors.map((author) => ({
      url: `${base}/author/${author.username}`,
      lastModified: author.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...topics.map((topic) => ({
      url: `${base}/topic/${topic.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.5,
    })),
    ...publications.map((publication) => ({
      url: `${base}/publication/${publication.slug}`,
      lastModified: publication.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
