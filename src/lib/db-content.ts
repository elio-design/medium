import type { PrismaClient } from "@prisma/client";
import { revalidateTag, unstable_cache } from "next/cache";
import { getDb } from "./db";
import type { SampleAuthor, SamplePost } from "./sample-data";
import { slugify } from "./utils";
import { parseThemePreference } from "./theme";

/**
 * Database-backed content for reader/account pages. When DATABASE_URL is
 * configured, pages read real rows from PostgreSQL; otherwise they fall back
 * to the clearly labeled sample data. Rows are mapped onto the
 * SamplePost/SampleAuthor view shapes the components already render.
 * Functions return null when no database is configured so callers can choose
 * the sample fallback; account-scoped functions additionally require a user id
 * and only ever return that user's rows.
 */

/**
 * A configured-but-unreachable database (first deploy before migrations run,
 * a paused free-tier Postgres, a typo'd DATABASE_URL) must not 500 every
 * reader page. Read helpers below return null on a database error — the same
 * signal as "no database configured" — so pages fall back to the labeled
 * sample content, while /api/health still reports degraded and the error is
 * logged server-side. Writes never go through here and still fail loud.
 * getDbSettings is deliberately not wrapped: an API route uses it and must
 * not mask a database error as "account not found".
 */
export async function safeDbRead<T>(
  read: () => Promise<T | null>,
): Promise<T | null> {
  try {
    return await read();
  } catch (error) {
    console.error(
      "[inkwell] database read failed; falling back to sample content:",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}

const PALETTE = ["#1a8917", "#b3541e", "#6b4fa1", "#1e5a8a", "#8a1e4f", "#4f6b1e"];
const COVERS = [
  "linear-gradient(135deg,#f2e8cf,#e3c878)",
  "linear-gradient(135deg,#d7e8d0,#7fb069)",
  "linear-gradient(135deg,#dbe7f3,#7aa5c4)",
  "linear-gradient(135deg,#f3dbe7,#c47aa5)",
  "linear-gradient(135deg,#e6ddf3,#9a7ac4)",
];

function pick<T>(items: T[], seed: string): T {
  let hash = 0;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return items[hash % items.length];
}

type DbUser = {
  username: string | null;
  name: string | null;
  isSample: boolean;
  profile?: { bio: string | null } | null;
  _count?: { followers?: number };
};

export function mapAuthor(user: DbUser): SampleAuthor {
  const username = user.username ?? "unknown";
  return {
    username,
    name: user.name ?? username,
    bio: user.profile?.bio ?? "",
    followers: user._count?.followers ?? 0,
    color: pick(PALETTE, username),
    isSample: user.isSample,
  };
}

const authorSelect = {
  username: true,
  name: true,
  isSample: true,
  profile: { select: { bio: true } },
  _count: { select: { followers: true } },
} as const;

/**
 * Card queries select only what cards render. The previous `include`
 * loaded every scalar — including contentText (up to 200k chars) — for
 * feed/search/library lists. Only the article detail query adds the body.
 */
const postCardSelect = {
  slug: true,
  title: true,
  subtitle: true,
  memberOnly: true,
  isSample: true,
  publishedAt: true,
  readingMinutes: true,
  status: true,
  deletedAt: true,
  author: { select: authorSelect },
  publication: { select: { name: true, slug: true } },
  topics: { select: { topic: { select: { name: true } } } },
  tags: { select: { tag: { select: { name: true } } } },
  claps: { select: { count: true } },
  _count: { select: { comments: true } },
} as const;

const postDetailSelect = {
  ...postCardSelect,
  contentText: true,
} as const;

type DbPost = {
  slug: string;
  title: string;
  subtitle: string | null;
  contentText?: string;
  memberOnly: boolean;
  isSample: boolean;
  publishedAt: Date | null;
  readingMinutes: number;
  author: DbUser;
  publication: { name: string; slug: string } | null;
  topics: { topic: { name: string } }[];
  tags: { tag: { name: string } }[];
  claps: { count: number }[];
  _count: { comments: number };
};

export function mapPost(post: DbPost): SamplePost {
  const author = mapAuthor(post.author);
  return {
    slug: post.slug,
    title: post.title,
    subtitle: post.subtitle ?? "",
    authorUsername: author.username,
    author,
    publication: post.publication?.name,
    publicationSlug: post.publication?.slug,
    topics: post.topics.map((t) => t.topic.name),
    tags: post.tags.map((t) => t.tag.name),
    publishedAt: (post.publishedAt ?? new Date()).toISOString(),
    readingMinutes: post.readingMinutes,
    claps: post.claps.reduce((sum, c) => sum + c.count, 0),
    comments: post._count.comments,
    memberOnly: post.memberOnly,
    isSample: post.isSample,
    cover: pick(COVERS, post.slug),
    body: post.contentText ? post.contentText.split(/\n{2,}/).filter(Boolean) : [],
  };
}

/** Authors the viewer has muted or blocked (or who blocked the viewer). */
async function excludedAuthorIds(
  db: PrismaClient,
  viewerId?: string,
): Promise<string[]> {
  if (!viewerId) return [];
  const [mutes, blocks] = await Promise.all([
    db.mute.findMany({ where: { muterId: viewerId }, select: { mutedId: true } }),
    db.block.findMany({
      where: { OR: [{ blockerId: viewerId }, { blockedId: viewerId }] },
      select: { blockerId: true, blockedId: true },
    }),
  ]);
  const ids = new Set<string>(mutes.map((m) => m.mutedId));
  for (const block of blocks) {
    ids.add(block.blockerId === viewerId ? block.blockedId : block.blockerId);
  }
  ids.delete(viewerId);
  return [...ids];
}

// A function, not a constant: the cutoff must be evaluated per query, or
// stories published after server start would stay hidden until restart.
function publishedWhere() {
  return {
    status: "PUBLISHED" as const,
    deletedAt: null,
    // Scheduled stories stay hidden until their publish time arrives.
    OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }],
  };
}

/** Published posts from the DB, or null when no database is configured. */
async function getDbPostsImpl(options?: {
  topic?: string;
  topicSlug?: string;
  authorUsername?: string;
  publicationSlug?: string;
  followingUserId?: string;
  viewerId?: string;
  limit?: number;
}): Promise<SamplePost[] | null> {
  const db = getDb();
  if (!db) return null;
  // Mute/block filtering applies to discovery surfaces; an author's own
  // profile page still lists their stories.
  const excluded = options?.authorUsername
    ? []
    : await excludedAuthorIds(db, options?.viewerId ?? options?.followingUserId);
  const topicSlug = options?.topicSlug ?? (options?.topic ? slugify(options.topic) : undefined);
  const posts = await db.post.findMany({
    where: {
      ...publishedWhere(),
      ...(excluded.length ? { authorId: { notIn: excluded } } : {}),
      ...(topicSlug
        ? { topics: { some: { topic: { slug: topicSlug } } } }
        : {}),
      ...(options?.authorUsername
        ? { author: { username: options.authorUsername } }
        : {}),
      ...(options?.publicationSlug
        ? { publication: { slug: options.publicationSlug } }
        : {}),
      ...(options?.followingUserId
        ? {
            AND: [
              {
                OR: [
                  { author: { followers: { some: { followerId: options.followingUserId } } } },
                  {
                    topics: {
                      some: {
                        topic: {
                          follows: { some: { userId: options.followingUserId } },
                        },
                      },
                    },
                  },
                  {
                    publication: {
                      follows: { some: { userId: options.followingUserId } },
                    },
                  },
                ],
              },
            ],
          }
        : {}),
    },
    orderBy: { publishedAt: "desc" },
    take: Math.min(options?.limit ?? 50, 100),
    select: postCardSelect,
  });
  return posts.map(mapPost);
}

async function getDbPostBySlugImpl(
  slug: string,
): Promise<{ post: SamplePost; moreFromAuthor: SamplePost[] } | null> {
  const db = getDb();
  if (!db) return null;
  const row = await db.post.findFirst({
    where: { slug, ...publishedWhere() },
    select: postDetailSelect,
  });
  if (!row) return null;
  const post = mapPost(row);
  const more = await getDbPostsImpl({ authorUsername: post.authorUsername, limit: 4 });
  return {
    post,
    moreFromAuthor: (more ?? []).filter((p) => p.slug !== slug),
  };
}

export type DbListSummary = {
  id: string;
  name: string;
  description: string;
  isPrivate: boolean;
  count: number;
  posts: SamplePost[];
};

async function getDbAuthorImpl(
  username: string,
  viewerId?: string,
): Promise<{
  author: SampleAuthor;
  posts: SamplePost[];
  following: boolean;
  isSelf: boolean;
  lists: DbListSummary[];
} | null> {
  const db = getDb();
  if (!db) return null;
  const user = await db.user.findFirst({
    where: { username, deletedAt: null },
    select: { id: true, ...authorSelect },
  });
  if (!user) return null;
  const isSelf = viewerId === user.id;
  const [posts, following, lists] = await Promise.all([
    getDbPostsImpl({ authorUsername: username }),
    viewerId && !isSelf
      ? db.userFollow
          .findUnique({
            where: { followerId_followingId: { followerId: viewerId, followingId: user.id } },
            select: { followerId: true },
          })
          .then(Boolean)
      : Promise.resolve(false),
    db.readingList.findMany({
      where: { ownerId: user.id, ...(isSelf ? {} : { isPrivate: false }) },
      orderBy: { updatedAt: "desc" },
      take: 50,
      include: {
        _count: { select: { items: true } },
        items: {
          take: 20,
          orderBy: { position: "asc" },
          include: { post: { select: postCardSelect } },
        },
      },
    }),
  ]);
  return {
    author: mapAuthor(user),
    posts: posts ?? [],
    following,
    isSelf,
    lists: lists.map((list) => ({
      id: list.id,
      name: list.name,
      description: list.description ?? "",
      isPrivate: list.isPrivate,
      count: list._count.items,
      posts: list.items
        .filter((item) => item.post.status === "PUBLISHED" && !item.post.deletedAt)
        .map((item) => mapPost(item.post)),
    })),
  };
}

// --- Topics & publications ---------------------------------------------------

export type DbTopicSummary = {
  name: string;
  slug: string;
  description: string;
  followers: number;
  posts: number;
  following: boolean;
};

async function getDbTopicsImpl(limit = 20): Promise<DbTopicSummary[] | null> {
  const db = getDb();
  if (!db) return null;
  const topics = await db.topic.findMany({
    take: Math.min(limit, 100),
    orderBy: { follows: { _count: "desc" } },
    include: { _count: { select: { follows: true, posts: true } } },
  });
  return topics.map((topic) => ({
    name: topic.name,
    slug: topic.slug,
    description: topic.description ?? "",
    followers: topic._count.follows,
    posts: topic._count.posts,
    following: false,
  }));
}

async function getDbTopicImpl(
  slug: string,
  viewerId?: string,
): Promise<{
  topic: DbTopicSummary;
  posts: SamplePost[];
  relatedTopics: DbTopicSummary[];
  topAuthors: (SampleAuthor & { following: boolean })[];
} | null> {
  const db = getDb();
  if (!db) return null;
  const topic = await db.topic.findUnique({
    where: { slug },
    include: { _count: { select: { follows: true, posts: true } } },
  });
  if (!topic) return null;
  const [posts, following, related, authorRows] = await Promise.all([
    getDbPostsImpl({ topicSlug: slug, viewerId }),
    viewerId
      ? db.topicFollow
          .findUnique({
            where: { userId_topicId: { userId: viewerId, topicId: topic.id } },
            select: { userId: true },
          })
          .then(Boolean)
      : Promise.resolve(false),
    db.topic.findMany({
      where: { slug: { not: slug } },
      take: 7,
      orderBy: { follows: { _count: "desc" } },
      include: { _count: { select: { follows: true, posts: true } } },
    }),
    db.post.findMany({
      where: { ...publishedWhere(), topics: { some: { topicId: topic.id } } },
      take: 100,
      select: { authorId: true },
    }),
  ]);
  const counts = new Map<string, number>();
  for (const row of authorRows) counts.set(row.authorId, (counts.get(row.authorId) ?? 0) + 1);
  const topAuthorIds = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id]) => id);
  const excluded = new Set(await excludedAuthorIds(db, viewerId));
  const authors = topAuthorIds.length
    ? await db.user.findMany({
        where: { id: { in: topAuthorIds.filter((id) => !excluded.has(id)) }, deletedAt: null },
        select: { id: true, ...authorSelect },
      })
    : [];
  const followedIds = viewerId && authors.length
    ? new Set(
        (
          await db.userFollow.findMany({
            where: { followerId: viewerId, followingId: { in: authors.map((a) => a.id) } },
            select: { followingId: true },
          })
        ).map((f) => f.followingId),
      )
    : new Set<string>();
  return {
    topic: {
      name: topic.name,
      slug: topic.slug,
      description: topic.description ?? "",
      followers: topic._count.follows,
      posts: topic._count.posts,
      following,
    },
    posts: posts ?? [],
    relatedTopics: related.map((t) => ({
      name: t.name,
      slug: t.slug,
      description: t.description ?? "",
      followers: t._count.follows,
      posts: t._count.posts,
      following: false,
    })),
    topAuthors: authors
      .sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0))
      .map((a) => ({ ...mapAuthor(a), following: followedIds.has(a.id) })),
  };
}

export type DbPublicationSummary = {
  name: string;
  slug: string;
  description: string;
  followers: number;
  isSample: boolean;
  following: boolean;
};

async function getDbPublicationImpl(
  slug: string,
  viewerId?: string,
): Promise<{
  publication: DbPublicationSummary;
  posts: SamplePost[];
  members: (SampleAuthor & { role: string; following: boolean })[];
} | null> {
  const db = getDb();
  if (!db) return null;
  const publication = await db.publication.findUnique({
    where: { slug },
    include: {
      _count: { select: { follows: true } },
      members: {
        take: 50,
        orderBy: { createdAt: "asc" },
        include: { user: { select: { id: true, deletedAt: true, ...authorSelect } } },
      },
    },
  });
  if (!publication) return null;
  const [posts, following] = await Promise.all([
    getDbPostsImpl({ publicationSlug: slug, viewerId }),
    viewerId
      ? db.publicationFollow
          .findUnique({
            where: {
              userId_publicationId: { userId: viewerId, publicationId: publication.id },
            },
            select: { userId: true },
          })
          .then(Boolean)
      : Promise.resolve(false),
  ]);
  const members = publication.members.filter((m) => !m.user.deletedAt);
  const followedIds = viewerId && members.length
    ? new Set(
        (
          await db.userFollow.findMany({
            where: {
              followerId: viewerId,
              followingId: { in: members.map((m) => m.user.id) },
            },
            select: { followingId: true },
          })
        ).map((f) => f.followingId),
      )
    : new Set<string>();
  return {
    publication: {
      name: publication.name,
      slug: publication.slug,
      description: publication.description ?? "",
      followers: publication._count.follows,
      isSample: publication.isSample,
      following,
    },
    posts: posts ?? [],
    members: members.map((m) => ({
      ...mapAuthor(m.user),
      role: m.role,
      following: followedIds.has(m.user.id),
    })),
  };
}

// --- Search ------------------------------------------------------------------

export type DbSearchResults = {
  stories: SamplePost[];
  people: (SampleAuthor & { following: boolean })[];
  publications: DbPublicationSummary[];
  topics: DbTopicSummary[];
};

async function searchDbImpl(
  q: string,
  viewerId?: string,
): Promise<DbSearchResults | null> {
  const db = getDb();
  if (!db) return null;
  const contains = { contains: q, mode: "insensitive" as const };
  const excluded = await excludedAuthorIds(db, viewerId);
  const [storyRows, peopleRows, publicationRows, topicRows] = await Promise.all([
    db.post.findMany({
      where: {
        ...publishedWhere(),
        ...(excluded.length ? { authorId: { notIn: excluded } } : {}),
        ...(q
          ? {
              AND: [
                {
                  OR: [
                    { title: contains },
                    { subtitle: contains },
                    { contentText: contains },
                    { tags: { some: { tag: { name: contains } } } },
                    { topics: { some: { topic: { name: contains } } } },
                  ],
                },
              ],
            }
          : {}),
      },
      orderBy: { publishedAt: "desc" },
      take: 20,
      select: postCardSelect,
    }),
    db.user.findMany({
      where: {
        deletedAt: null,
        username: { not: null },
        ...(excluded.length ? { id: { notIn: excluded } } : {}),
        // Respect the discoverability setting (absent settings = discoverable).
        OR: [{ settings: null }, { settings: { profileDiscoverable: true } }],
        ...(q
          ? {
              AND: [
                {
                  OR: [
                    { name: contains },
                    { username: contains },
                    { profile: { bio: contains } },
                  ],
                },
              ],
            }
          : {}),
      },
      take: 20,
      orderBy: { followers: { _count: "desc" } },
      select: { id: true, ...authorSelect },
    }),
    db.publication.findMany({
      where: q ? { OR: [{ name: contains }, { description: contains }] } : {},
      take: 20,
      orderBy: { follows: { _count: "desc" } },
      include: { _count: { select: { follows: true } } },
    }),
    db.topic.findMany({
      where: q ? { OR: [{ name: contains }, { description: contains }] } : {},
      take: 20,
      orderBy: { follows: { _count: "desc" } },
      include: { _count: { select: { follows: true, posts: true } } },
    }),
  ]);

  const [followedUsers, followedPubs, followedTopics] = viewerId
    ? await Promise.all([
        db.userFollow.findMany({
          where: { followerId: viewerId, followingId: { in: peopleRows.map((p) => p.id) } },
          select: { followingId: true },
        }),
        db.publicationFollow.findMany({
          where: {
            userId: viewerId,
            publicationId: { in: publicationRows.map((p) => p.id) },
          },
          select: { publicationId: true },
        }),
        db.topicFollow.findMany({
          where: { userId: viewerId, topicId: { in: topicRows.map((t) => t.id) } },
          select: { topicId: true },
        }),
      ])
    : [[], [], []];
  const followedUserIds = new Set(followedUsers.map((f) => f.followingId));
  const followedPubIds = new Set(followedPubs.map((f) => f.publicationId));
  const followedTopicIds = new Set(followedTopics.map((f) => f.topicId));

  return {
    stories: storyRows.map(mapPost),
    people: peopleRows.map((p) => ({
      ...mapAuthor(p),
      following: followedUserIds.has(p.id),
    })),
    publications: publicationRows.map((p) => ({
      name: p.name,
      slug: p.slug,
      description: p.description ?? "",
      followers: p._count.follows,
      isSample: p.isSample,
      following: followedPubIds.has(p.id),
    })),
    topics: topicRows.map((t) => ({
      name: t.name,
      slug: t.slug,
      description: t.description ?? "",
      followers: t._count.follows,
      posts: t._count.posts,
      following: followedTopicIds.has(t.id),
    })),
  };
}

// --- Library (account-scoped) ------------------------------------------------

export type DbLibrary = {
  saved: SamplePost[];
  lists: DbListSummary[];
  history: { post: SamplePost; progress: number; lastReadAt: string }[];
  highlights: {
    id: string;
    quote: string;
    note: string;
    createdAt: string;
    postTitle: string;
    postSlug: string;
  }[];
};

async function getDbLibraryImpl(userId: string): Promise<DbLibrary | null> {
  const db = getDb();
  if (!db) return null;
  const visiblePost = { status: "PUBLISHED" as const, deletedAt: null };
  const [bookmarks, lists, history, highlights] = await Promise.all([
    db.bookmark.findMany({
      where: { userId, post: visiblePost },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { post: { select: postCardSelect } },
    }),
    db.readingList.findMany({
      where: { ownerId: userId },
      orderBy: { updatedAt: "desc" },
      take: 50,
      include: {
        _count: { select: { items: true } },
        items: {
          take: 20,
          orderBy: { position: "asc" },
          where: { post: visiblePost },
          include: { post: { select: postCardSelect } },
        },
      },
    }),
    db.readingHistory.findMany({
      where: { userId, post: visiblePost },
      orderBy: { lastReadAt: "desc" },
      take: 50,
      include: { post: { select: postCardSelect } },
    }),
    db.highlight.findMany({
      where: { userId, post: visiblePost },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { post: { select: { title: true, slug: true } } },
    }),
  ]);
  return {
    saved: bookmarks.map((b) => mapPost(b.post)),
    lists: lists.map((list) => ({
      id: list.id,
      name: list.name,
      description: list.description ?? "",
      isPrivate: list.isPrivate,
      count: list._count.items,
      posts: list.items.map((item) => mapPost(item.post)),
    })),
    history: history.map((h) => ({
      post: mapPost(h.post),
      progress: h.progress,
      lastReadAt: h.lastReadAt.toISOString(),
    })),
    highlights: highlights.map((h) => ({
      id: h.id,
      quote: h.quote,
      note: h.note ?? "",
      createdAt: h.createdAt.toISOString(),
      postTitle: h.post.title,
      postSlug: h.post.slug,
    })),
  };
}

// --- Notifications (account-scoped) ------------------------------------------

export type DbNotificationItem = {
  id: string;
  text: string;
  detail: string;
  unread: boolean;
  href: string | null;
};

function notificationText(type: string, actor: string, postTitle?: string | null): string {
  switch (type) {
    case "FOLLOW":
      return `${actor} started following you.`;
    case "CLAP":
      return `${actor} clapped for ${postTitle ? `“${postTitle}”` : "your story"}.`;
    case "COMMENT":
      return `${actor} responded to ${postTitle ? `“${postTitle}”` : "your story"}.`;
    case "COMMENT_REPLY":
      return `${actor} replied to your response${postTitle ? ` on “${postTitle}”` : ""}.`;
    case "MENTION":
      return `${actor} mentioned you${postTitle ? ` in “${postTitle}”` : ""}.`;
    case "POST_PUBLISHED":
      return `${actor} published ${postTitle ? `“${postTitle}”` : "a new story"}.`;
    case "PUBLICATION_POST":
      return `${postTitle ? `“${postTitle}”` : "A new story"} was published in a publication you follow.`;
    default:
      return postTitle ? `Update on “${postTitle}”.` : "You have a new notification.";
  }
}

async function getDbNotificationsImpl(
  userId: string,
  unreadOnly: boolean,
): Promise<{ items: DbNotificationItem[]; unreadCount: number } | null> {
  const db = getDb();
  if (!db) return null;
  const [rows, unreadCount] = await Promise.all([
    db.notification.findMany({
      where: { recipientId: userId, ...(unreadOnly ? { readAt: null } : {}) },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        actor: { select: { name: true, username: true } },
        post: { select: { title: true, slug: true } },
      },
    }),
    db.notification.count({ where: { recipientId: userId, readAt: null } }),
  ]);
  return {
    unreadCount,
    items: rows.map((row) => ({
      id: row.id,
      text: notificationText(
        row.type,
        row.actor?.name ?? row.actor?.username ?? "Someone",
        row.post?.title,
      ),
      detail: row.createdAt.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      unread: row.readAt === null,
      href: row.post ? `/article/${row.post.slug}` : null,
    })),
  };
}

async function getDbUnreadCountImpl(userId: string): Promise<number | null> {
  const db = getDb();
  if (!db) return null;
  return db.notification.count({ where: { recipientId: userId, readAt: null } });
}

// --- Settings (account-scoped) -----------------------------------------------

export type DbSettings = {
  name: string;
  username: string;
  email: string;
  bio: string;
  location: string;
  website: string;
  newsletterEnabled: boolean;
  emailNotifications: boolean;
  digestFrequency: string;
  theme: string;
  defaultLicense: string;
  profileDiscoverable: boolean;
};

export async function getDbSettings(userId: string): Promise<DbSettings | null> {
  const db = getDb();
  if (!db) return null;
  const user = await db.user.findFirst({
    where: { id: userId, deletedAt: null },
    include: { profile: true, settings: true },
  });
  if (!user) return null;
  return {
    name: user.name ?? "",
    username: user.username ?? "",
    email: user.email ?? "",
    bio: user.profile?.bio ?? "",
    location: user.profile?.location ?? "",
    website: user.profile?.website ?? "",
    newsletterEnabled: user.profile?.newsletterEnabled ?? false,
    emailNotifications: user.settings?.emailNotifications ?? true,
    digestFrequency: user.settings?.digestFrequency ?? "weekly",
    theme: parseThemePreference(user.settings?.theme),
    defaultLicense: user.settings?.defaultLicense ?? "all-rights-reserved",
    profileDiscoverable: user.settings?.profileDiscoverable ?? true,
  };
}

// --- Right rail / header ------------------------------------------------------

async function getDbRightRailImpl(viewerId?: string): Promise<{
  staffPicks: SamplePost[];
  topics: DbTopicSummary[];
  authors: (SampleAuthor & { following: boolean })[];
} | null> {
  const db = getDb();
  if (!db) return null;
  // Excluded-author lookup and topics run alongside the feed query's
  // own exclusion check instead of after it (was a 4-step waterfall).
  const [posts, topics, excluded] = await Promise.all([
    getDbPostsImpl({ viewerId, limit: 20 }),
    getDbTopicsImpl(7),
    excludedAuthorIds(db, viewerId),
  ]);
  const staffPicks = [...(posts ?? [])].sort((a, b) => b.claps - a.claps).slice(0, 3);
  const authorRows = await db.user.findMany({
    where: {
      deletedAt: null,
      username: { not: null },
      ...(viewerId ? { id: { not: viewerId } } : {}),
      ...(excluded.length ? { id: { notIn: excluded } } : {}),
    },
    take: 3,
    orderBy: { followers: { _count: "desc" } },
    select: { id: true, ...authorSelect },
  });
  const followedIds = viewerId && authorRows.length
    ? new Set(
        (
          await db.userFollow.findMany({
            where: { followerId: viewerId, followingId: { in: authorRows.map((a) => a.id) } },
            select: { followingId: true },
          })
        ).map((f) => f.followingId),
      )
    : new Set<string>();
  return {
    staffPicks,
    topics: topics ?? [],
    authors: authorRows.map((a) => ({
      ...mapAuthor(a),
      following: followedIds.has(a.id),
    })),
  };
}

/** Unread notification count for the header badge (one indexed count). */
async function getDbHeaderStateImpl(userId: string): Promise<number> {
  const db = getDb();
  if (!db) return 0;
  return db.notification.count({ where: { recipientId: userId, readAt: null } });
}

/**
 * Public, non-personalized reads are cached for 60s. Every page is
 * force-dynamic and the database may be a region away from the function,
 * so an uncached landing page pays several cross-region round-trips on
 * every visit. Only reads with no viewer are cached: mute/block filtering
 * and the following feed stay per-request, article bodies and all
 * account-scoped reads are never cached, and mutations that change what
 * cards show invalidate the tag immediately (see invalidatePublicContent).
 * A database error throws inside the cached function, so a transient
 * failure is never cached as "no content".
 */
export const PUBLIC_CONTENT_TAG = "inkwell-public-content";

export function invalidatePublicContent(): void {
  revalidateTag(PUBLIC_CONTENT_TAG);
}

type PublicPostsOptions = Omit<
  NonNullable<Parameters<typeof getDbPostsImpl>[0]>,
  "viewerId" | "followingUserId"
>;

const getCachedPublicPosts = unstable_cache(
  async (options: PublicPostsOptions) => getDbPostsImpl(options),
  ["inkwell-public-posts"],
  { revalidate: 60, tags: [PUBLIC_CONTENT_TAG] },
);

const getCachedTopics = unstable_cache(
  async (limit: number) => getDbTopicsImpl(limit),
  ["inkwell-public-topics"],
  { revalidate: 60, tags: [PUBLIC_CONTENT_TAG] },
);

export const getDbPosts = (
  options?: Parameters<typeof getDbPostsImpl>[0],
): ReturnType<typeof getDbPostsImpl> =>
  options?.viewerId || options?.followingUserId
    ? safeDbRead(() => getDbPostsImpl(options))
    : safeDbRead(() => getCachedPublicPosts(options ?? {}));
export const getDbPostBySlug = (...args: Parameters<typeof getDbPostBySlugImpl>): ReturnType<typeof getDbPostBySlugImpl> =>
  safeDbRead(() => getDbPostBySlugImpl(...args));
export const getDbAuthor = (...args: Parameters<typeof getDbAuthorImpl>): ReturnType<typeof getDbAuthorImpl> =>
  safeDbRead(() => getDbAuthorImpl(...args));
export const getDbTopics = (limit = 20): ReturnType<typeof getDbTopicsImpl> =>
  safeDbRead(() => getCachedTopics(limit));
export const getDbTopic = (...args: Parameters<typeof getDbTopicImpl>): ReturnType<typeof getDbTopicImpl> =>
  safeDbRead(() => getDbTopicImpl(...args));
export const getDbPublication = (...args: Parameters<typeof getDbPublicationImpl>): ReturnType<typeof getDbPublicationImpl> =>
  safeDbRead(() => getDbPublicationImpl(...args));
export const searchDb = (...args: Parameters<typeof searchDbImpl>): ReturnType<typeof searchDbImpl> =>
  safeDbRead(() => searchDbImpl(...args));
export const getDbLibrary = (...args: Parameters<typeof getDbLibraryImpl>): ReturnType<typeof getDbLibraryImpl> =>
  safeDbRead(() => getDbLibraryImpl(...args));
export const getDbNotifications = (...args: Parameters<typeof getDbNotificationsImpl>): ReturnType<typeof getDbNotificationsImpl> =>
  safeDbRead(() => getDbNotificationsImpl(...args));
export const getDbUnreadCount = (...args: Parameters<typeof getDbUnreadCountImpl>): ReturnType<typeof getDbUnreadCountImpl> =>
  safeDbRead(() => getDbUnreadCountImpl(...args));
export const getDbRightRail = (...args: Parameters<typeof getDbRightRailImpl>): ReturnType<typeof getDbRightRailImpl> =>
  safeDbRead(() => getDbRightRailImpl(...args));
export const getDbHeaderState = async (
  ...args: Parameters<typeof getDbHeaderStateImpl>
): Promise<number> => (await safeDbRead(() => getDbHeaderStateImpl(...args))) ?? 0;

/** Stored theme only — layout must not load full profile/settings rows. */
export async function getDbTheme(userId: string): Promise<string | null> {
  const db = getDb();
  if (!db) return null;
  const row = await db.userSettings.findUnique({
    where: { userId },
    select: { theme: true },
  });
  return row?.theme ?? null;
}
