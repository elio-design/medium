import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import StoryCard from "@/components/StoryCard";
import RightRail from "@/components/RightRail";
import { samplePosts, sampleTopics, type SamplePost } from "@/lib/sample-data";
import { getDbPosts, getDbTopics } from "@/lib/db-content";
import { slugify } from "@/lib/utils";
import { getCurrentUser } from "@/lib/auth-guard";

export const metadata: Metadata = { title: "Home" };

// Reads from PostgreSQL when configured (sample fallback otherwise).
export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; topic?: string }>;
}) {
  const { tab = "for-you", topic } = await searchParams;

  const user = await getCurrentUser();
  const [fromDb, dbTopics] = await Promise.all([
    getDbPosts({
      topic,
      viewerId: user?.id,
      followingUserId: tab === "following" ? user?.id : undefined,
    }),
    getDbTopics(6),
  ]);
  const topicTabs = dbTopics
    ? dbTopics.map((t) => t.name)
    : sampleTopics.slice(0, 6);

  let posts: SamplePost[];
  if (fromDb) {
    // Database-backed feed. "Following" needs a signed-in user; without one
    // it is honestly empty rather than showing sample follows.
    posts = tab === "following" && !user ? [] : [...fromDb];
    if (tab !== "latest" && tab !== "following") {
      posts.sort((a, b) => b.claps - a.claps);
    }
  } else {
    posts = [...samplePosts];
    if (tab === "following") {
      // Sample account follows Maya Chen and Priya Nair.
      posts = posts.filter((p) =>
        ["maya-chen", "priya-nair"].includes(p.authorUsername),
      );
    } else if (tab === "latest") {
      posts.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    } else {
      posts.sort((a, b) => b.claps - a.claps);
    }
    if (topic) {
      posts = posts.filter((p) =>
        p.topics.some((t) => t.toLowerCase() === topic.toLowerCase()),
      );
    }
  }

  const tabs = [
    { key: "for-you", label: "For you" },
    { key: "following", label: "Following" },
    { key: "latest", label: "Latest" },
  ];

  return (
    <div className="feed-layout">
      <div className="feed-main">
        <nav className="feed-tabs" aria-label="Feed">
          {tabs.map((t) => (
            <Link
              key={t.key}
              href={`/home?tab=${t.key}`}
              className={!topic && tab === t.key ? "active" : ""}
            >
              {t.label}
            </Link>
          ))}
          {topicTabs.map((name) => (
            <Link
              key={name}
              href={`/home?topic=${encodeURIComponent(name)}`}
              className={topic && slugify(topic) === slugify(name) ? "active" : ""}
            >
              {name}
            </Link>
          ))}
        </nav>
        {posts.length === 0 ? (
          <div className="empty-state">
            <h2>Nothing here yet</h2>
            <p>Follow authors and topics to fill this feed.</p>
            <Link href="/search" className="btn btn-green">Explore Inkwell</Link>
          </div>
        ) : (
          posts.map((post) => <StoryCard key={post.slug} post={post} />)
        )}
      </div>
      <Suspense fallback={<aside className="right-rail" aria-hidden="true"><div className="skeleton-bar" /><div className="skeleton-bar skeleton-line-short" /><div className="skeleton-bar" /></aside>}>
        <RightRail />
      </Suspense>
    </div>
  );
}
