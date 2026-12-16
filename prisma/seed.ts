import { PrismaClient } from "@prisma/client";
import {
  sampleAuthors,
  sampleComments,
  samplePosts,
  samplePublications,
  sampleTopics,
} from "../src/lib/sample-data";
import { excerpt, slugify } from "../src/lib/utils";

/**
 * Sample-content sync. Runs on every deploy (see
 * scripts/migrate-if-configured.mjs) and is safe by construction:
 *
 * - Every write targets rows flagged isSample=true, or creates new
 *   sample rows. If a slug/username already exists on a REAL row
 *   (isSample=false — a writer or guest got there first), that item is
 *   skipped entirely; real content is never updated or overwritten.
 * - Engagement (claps/comments/follows) is seeded only between sample
 *   authors and sample posts, with deterministic counts, so re-runs
 *   converge instead of accumulating.
 * - Remove sample rows before public launch.
 */
const prisma = new PrismaClient();

const RESPONSE_POOL = [
  "Sample response. This reframed how I think about the whole problem — saving it for the team.",
  "Sample response. The second half especially. Would love a follow-up with examples.",
  "Sample response. Disagree with one premise, but the argument is so clean I had to applaud.",
  "Sample response. Read this twice. The quiet parts are doing the heavy lifting.",
  "Sample response. Sending this to everyone I work with.",
  "Sample response. This is the piece I wish existed when I started.",
];

async function main() {
  const users = new Map<string, string>();
  for (const author of sampleAuthors) {
    const existing = await prisma.user.findUnique({
      where: { username: author.username },
      select: { id: true, isSample: true },
    });
    if (existing && !existing.isSample) {
      console.log(`[seed] @${author.username} is a real account; skipping.`);
      continue;
    }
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
      update: { name: author.name },
    });
    // Keep sample bios current without touching real profiles.
    await prisma.profile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, bio: author.bio },
      update: { bio: author.bio },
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

  // Sample publications (guarded: real slug owners are skipped).
  const publications = new Map<string, string>();
  for (const pub of samplePublications) {
    const ownerId = users.get(pub.ownerUsername);
    if (!ownerId) continue;
    const existingPub = await prisma.publication.findUnique({
      where: { slug: pub.slug },
      select: { id: true, isSample: true },
    });
    if (existingPub && !existingPub.isSample) continue;
    const fields = {
      name: pub.name, description: pub.description, coverUrl: pub.coverImageUrl,
      category: pub.category, isPremium: pub.isPremium,
      monthlyPriceCents: pub.monthlyPriceCents ?? null,
      yearlyPriceCents: pub.yearlyPriceCents ?? null,
    };
    const record = await prisma.publication.upsert({
      where: { slug: pub.slug },
      create: { slug: pub.slug, ...fields, isSample: true, ownerId, createdAt: new Date(pub.createdAt) },
      update: fields,
    });
    publications.set(pub.name, record.id);
    for (const [i, username] of pub.memberUsernames.entries()) {
      const userId = users.get(username);
      if (!userId) continue;
      await prisma.publicationMember.upsert({
        where: { publicationId_userId: { publicationId: record.id, userId } },
        create: { publicationId: record.id, userId, role: i === 0 ? "OWNER" : i === 1 ? "EDITOR" : "WRITER" },
        update: {},
      });
    }
  }
  const sampleUserIds = [...users.values()];

  for (const [index, post] of samplePosts.entries()) {
    const authorId = users.get(post.authorUsername);
    if (!authorId) continue;
    const existing = await prisma.post.findUnique({
      where: { slug: post.slug },
      select: { id: true, isSample: true },
    });
    if (existing && !existing.isSample) {
      console.log(`[seed] /${post.slug} is real content; skipping.`);
      continue;
    }
    const contentText = post.body.join("\n\n");
    const topicPub: Record<string, string> = {
      "Artificial Intelligence": "Signal & Noise", Programming: "Signal & Noise",
      Money: "The Long View", Science: "Field Notes", Health: "Field Notes", Culture: "City Limits",
    };
    const pubName = post.publication ?? post.topics.map((t) => topicPub[t]).find(Boolean);
    // Sample bodies are short; the curated readingMinutes in
    // sample-data is what cards should show (was computed as 1 min).
    const fields = {
      title: post.title,
      subtitle: post.subtitle,
      excerpt: excerpt(contentText),
      contentText,
      memberOnly: post.memberOnly,
      publishedAt: new Date(post.publishedAt),
      readingMinutes: post.readingMinutes,
      // Pexels CDN cover (guarded: this update only ever touches
      // isSample rows; real posts with this slug are skipped above).
      coverImageUrl: post.coverImageUrl ?? null,
    };
    const record = await prisma.post.upsert({
      where: { slug: post.slug },
      create: {
        slug: post.slug,
        ...fields,
        status: "PUBLISHED",
        isSample: true,
        authorId,
        publicationId: pubName ? (publications.get(pubName) ?? null) : null,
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
      update: {
        ...fields,
        ...(pubName && publications.get(pubName)
          ? { publicationId: publications.get(pubName) }
          : {}),
      },
    });

    // Deterministic sample claps: split the curated total across the
    // other sample authors so cards show real, varied counts.
    const clappers = sampleUserIds.filter((id) => id !== authorId);
    const perClapper = Math.floor(post.claps / Math.max(clappers.length, 1));
    for (const [i, userId] of clappers.entries()) {
      const count = i === 0 ? post.claps - perClapper * (clappers.length - 1) : perClapper;
      if (count <= 0) continue;
      await prisma.clap.upsert({
        where: { userId_postId: { userId, postId: record.id } },
        create: { userId, postId: record.id, count },
        update: { count },
      });
    }

    // A few labeled sample responses per story (not the curated
    // hundreds — those would be fake rows; counts stay honest-ish).
    const responders = sampleAuthors.filter((a) => a.username !== post.authorUsername);
    for (let r = 0; r < 3; r += 1) {
      const responder = responders[(index + r) % responders.length];
      const responderId = users.get(responder.username);
      if (!responderId) continue;
      const text = RESPONSE_POOL[(index * 3 + r) % RESPONSE_POOL.length];
      const found = await prisma.comment.findFirst({
        where: { postId: record.id, authorId: responderId, content: text },
        select: { id: true },
      });
      if (!found) {
        await prisma.comment.create({
          data: {
            postId: record.id,
            authorId: responderId,
            content: text,
            createdAt: new Date(
              new Date(post.publishedAt).getTime() + (r + 2) * 3_600_000,
            ),
          },
        });
      }
    }
  }

  // Curated sample comments on the first story (existing behavior).
  const firstPost = await prisma.post.findUnique({
    where: { slug: samplePosts[0].slug },
    select: { id: true, isSample: true },
  });
  if (firstPost?.isSample) {
    for (const comment of sampleComments) {
      const commenterId = users.get(comment.username);
      if (!commenterId) continue;
      const found = await prisma.comment.findFirst({
        where: { postId: firstPost.id, authorId: commenterId, content: comment.text },
        select: { id: true },
      });
      if (!found) {
        await prisma.comment.create({
          data: {
            postId: firstPost.id,
            authorId: commenterId,
            content: comment.text,
            createdAt: new Date(comment.createdAt),
          },
        });
      }
    }
    const authorId = users.get(samplePosts[0].authorUsername);
    if (authorId) {
      const draft = await prisma.post.findUnique({
        where: { slug: "sample-starter-draft" },
        select: { isSample: true },
      });
      if (!draft || draft.isSample) {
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
      }
    }
  }

  // Sample follow graph: a denser web so follower counts and the
  // Following feed look alive. Sample-to-sample only.
  const pairs: Array<[string, string]> = [
    ["maya-chen", "priya-nair"],
    ["jonas-reyes", "maya-chen"],
    ["priya-nair", "maya-chen"],
    ["elena-voss", "maya-chen"],
    ["marcus-lee", "priya-nair"],
    ["maya-chen", "elena-voss"],
    ["jonas-reyes", "priya-nair"],
    ["priya-nair", "jonas-reyes"],
    ["elena-voss", "jonas-reyes"],
    ["marcus-lee", "maya-chen"],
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

  console.log("Seed complete: sample authors, topics, publication, posts, claps, responses, follows.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
