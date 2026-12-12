import { PrismaClient } from "@prisma/client";
import {
  sampleAuthors,
  sampleComments,
  samplePosts,
  samplePublication,
  sampleTopics,
} from "../src/lib/sample-data";
import { excerpt, readingMinutes, slugify } from "../src/lib/utils";

/**
 * Seeds clearly labeled sample content (isSample=true) so a fresh database
 * demonstrates the full product. Safe to re-run: everything upserts.
 * Remove sample rows before public launch.
 */
const prisma = new PrismaClient();

async function main() {
  const users = new Map<string, string>();
  for (const author of sampleAuthors) {
    const user = await prisma.user.upsert({
      where: { username: author.username },
      create: {
        username: author.username,
        name: author.name,
        email: `${author.username}@sample.inkwell.invalid`,
        isSample: true,
        profile: { create: { bio: author.bio } },
        settings: { create: { theme: "corporate" } },
      },
      update: { name: author.name, isSample: true },
    });
    users.set(author.username, user.id);
  }

  for (const name of sampleTopics) {
    await prisma.topic.upsert({
      where: { slug: slugify(name) },
      create: { slug: slugify(name), name },
      update: { name },
    });
  }

  const ownerId = users.get("maya-chen");
  if (!ownerId) throw new Error("Seed owner missing");
  const publication = await prisma.publication.upsert({
    where: { slug: samplePublication.slug },
    create: {
      slug: samplePublication.slug,
      name: samplePublication.name,
      description: samplePublication.description,
      isSample: true,
      ownerId,
      members: { create: { userId: ownerId, role: "OWNER" } },
    },
    update: { name: samplePublication.name, description: samplePublication.description },
  });

  for (const post of samplePosts) {
    const authorId = users.get(post.authorUsername);
    if (!authorId) continue;
    const contentText = post.body.join("\n\n");
    const record = await prisma.post.upsert({
      where: { slug: post.slug },
      create: {
        slug: post.slug,
        title: post.title,
        subtitle: post.subtitle,
        excerpt: excerpt(contentText),
        contentText,
        status: "PUBLISHED",
        memberOnly: post.memberOnly,
        isSample: true,
        publishedAt: new Date(post.publishedAt),
        readingMinutes: readingMinutes(contentText),
        authorId,
        publicationId: post.publication ? publication.id : null,
        topics: {
          create: post.topics.map((name) => ({
            topic: {
              connectOrCreate: {
                where: { slug: slugify(name) },
                create: { slug: slugify(name), name },
              },
            },
          })),
        },
        tags: {
          create: post.tags.map((name) => ({
            tag: {
              connectOrCreate: {
                where: { slug: slugify(name) },
                create: { slug: slugify(name), name },
              },
            },
          })),
        },
      },
      update: { title: post.title, subtitle: post.subtitle, contentText },
    });

    // A starter draft for the first sample author.
    if (post.slug === samplePosts[0].slug) {
      await prisma.post.upsert({
        where: { slug: "sample-starter-draft" },
        create: {
          slug: "sample-starter-draft",
          title: "Sample starter draft",
          subtitle: "Edit me in the editor once signed in.",
          contentText: "This draft exists so the Stories manager has something to show.",
          status: "DRAFT",
          isSample: true,
          authorId,
        },
        update: {},
      });

      for (const comment of sampleComments) {
        const commenterId = users.get(comment.username);
        if (!commenterId) continue;
        const existing = await prisma.comment.findFirst({
          where: { postId: record.id, authorId: commenterId, content: comment.text },
        });
        if (!existing) {
          await prisma.comment.create({
            data: {
              postId: record.id,
              authorId: commenterId,
              content: comment.text,
              createdAt: new Date(comment.createdAt),
            },
          });
        }
      }
    }
  }

  // Sample follow graph: Maya follows Priya, Jonas follows Maya.
  const pairs: Array<[string, string]> = [
    ["maya-chen", "priya-nair"],
    ["jonas-reyes", "maya-chen"],
  ];
  for (const [follower, following] of pairs) {
    const followerId = users.get(follower);
    const followingId = users.get(following);
    if (!followerId || !followingId) continue;
    await prisma.userFollow.upsert({
      where: { followerId_followingId: { followerId, followingId } },
      create: { followerId, followingId },
      update: {},
    });
  }

  console.log("Seed complete: sample authors, topics, publication, posts, comments, follows.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
