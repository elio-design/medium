import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import FollowButton from "@/components/FollowButton";
import StoryCard, { Avatar } from "@/components/StoryCard";
import { getCurrentUser } from "@/lib/auth-guard";
import { getDbTopic } from "@/lib/db-content";
import { samplePosts, sampleTopics } from "@/lib/sample-data";
import { formatCount } from "@/lib/utils";

// Reads from PostgreSQL when configured (sample fallback otherwise).
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const fromDb = await getDbTopic(slug);
  if (fromDb) return { title: fromDb.topic.name, description: fromDb.topic.description };
  const topic = sampleTopics.find((t) => t.toLowerCase() === slug);
  return { title: topic ?? "Topic not found" };
}

export default async function TopicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const fromDb = await getDbTopic(slug, user?.id);

  if (!fromDb) {
    // No database configured: labeled sample fallback.
    const topic = sampleTopics.find((t) => t.toLowerCase() === slug);
    if (!topic) notFound();
    const posts = samplePosts.filter((p) => p.topics.includes(topic));
    return (
      <div className="page">
        <p className="muted">Topic · sample</p>
        <h1>{topic}</h1>
        <p className="page-lede">
          Stories, ideas, and expertise in {topic.toLowerCase()} from writers on Inkwell.
        </p>
        <FollowButton targetType="topic" targetId={slug} />
        <div style={{ marginTop: 24 }}>
          {posts.length === 0 ? (
            <div className="empty-state">
              <h2>No sample stories yet</h2>
              <p>Stories in {topic} will appear here as writers publish.</p>
            </div>
          ) : (
            posts.map((post) => <StoryCard key={post.slug} post={post} />)
          )}
        </div>
      </div>
    );
  }

  const { topic, posts, relatedTopics, topAuthors } = fromDb;
  return (
    <div className="page">
      <h1>{topic.name}</h1>
      <p className="page-lede">
        {topic.description ||
          `Stories, ideas, and expertise in ${topic.name.toLowerCase()} from writers on Inkwell.`}
      </p>
      <p className="profile-stats">
        {formatCount(topic.followers)} followers · {formatCount(topic.posts)}{" "}
        {topic.posts === 1 ? "story" : "stories"}
      </p>
      <FollowButton
        targetType="topic"
        targetId={topic.slug}
        initialFollowing={topic.following}
      />
      <div style={{ marginTop: 24 }}>
        {posts.length === 0 ? (
          <div className="empty-state">
            <h2>No stories yet</h2>
            <p>Stories in {topic.name} will appear here as writers publish.</p>
          </div>
        ) : (
          posts.map((post) => <StoryCard key={post.slug} post={post} />)
        )}
      </div>

      {topAuthors.length > 0 ? (
        <section style={{ marginTop: 48 }}>
          <h2>Top writers in {topic.name}</h2>
          {topAuthors.map((author) => (
            <div key={author.username} className="list-row">
              <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <Avatar name={author.name} color={author.color} size="md" />
                <div>
                  <h3>
                    <Link href={`/author/${author.username}`}>{author.name}</Link>
                  </h3>
                  <p>
                    {formatCount(author.followers)} followers
                    {author.isSample ? " · sample author" : ""}
                  </p>
                </div>
              </div>
              <FollowButton
                targetType="user"
                targetId={author.username}
                initialFollowing={author.following}
              />
            </div>
          ))}
        </section>
      ) : null}

      {relatedTopics.length > 0 ? (
        <section style={{ marginTop: 48 }}>
          <h2>Related topics</h2>
          <div className="chip-row">
            {relatedTopics.map((related) => (
              <Link key={related.slug} href={`/topic/${related.slug}`} className="chip">
                {related.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
