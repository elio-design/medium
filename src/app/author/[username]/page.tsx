import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import FollowButton from "@/components/FollowButton";
import SubscribePanel from "@/components/SubscribePanel";
import StoryCard, { Avatar } from "@/components/StoryCard";
import { authorByUsername, samplePosts } from "@/lib/sample-data";
import { getDbAuthor } from "@/lib/db-content";
import { getCurrentUser } from "@/lib/auth-guard";
import { formatCount } from "@/lib/utils";

// Reads from PostgreSQL when configured (sample fallback otherwise).
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const author = (await getDbAuthor(username))?.author ?? authorByUsername(username);
  return { title: author ? author.name : "Author not found" };
}

export default async function AuthorPage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { username } = await params;
  const { tab = "stories" } = await searchParams;
  const user = await getCurrentUser();
  const fromDb = await getDbAuthor(username, user?.id);
  const author = fromDb?.author ?? authorByUsername(username);
  if (!author) notFound();
  const posts =
    fromDb?.posts ?? samplePosts.filter((p) => p.authorUsername === username);

  return (
    <div className="page">
      <div className="profile-header">
        <Avatar name={author.name} color={author.color} size="lg" />
        <div>
          <h1>{author.name}</h1>
          <p className="profile-bio">{author.bio}</p>
          <p className="profile-stats">
            {formatCount(author.followers)} followers · {posts.length}{" "}
            {author.isSample !== false ? "sample " : ""}
            {posts.length === 1 ? "story" : "stories"}
          </p>
          {fromDb?.isSelf ? null : (
            <FollowButton
              targetType="user"
              targetId={author.username}
              initialFollowing={fromDb?.following ?? false}
            />
          )}
        </div>
      </div>
      {fromDb?.isSelf ? null : <SubscribePanel targetType="writer" targetId={author.username} name={author.name} />}

      <nav className="tabs" aria-label="Author">
        <Link href={`/author/${username}`} className={tab === "stories" ? "active" : ""}>Stories</Link>
        <Link href={`/author/${username}?tab=about`} className={tab === "about" ? "active" : ""}>About</Link>
        <Link href={`/author/${username}?tab=lists`} className={tab === "lists" ? "active" : ""}>Lists</Link>
      </nav>

      {tab === "about" ? (
        <div className="legal-body">
          <p>{author.bio}</p>
          {author.isSample !== false ? (
            <p>
              This is a fictional sample profile used to demonstrate the
              platform while it is in development.
            </p>
          ) : null}
        </div>
      ) : tab === "lists" ? (
        fromDb && fromDb.lists.length > 0 ? (
          fromDb.lists.map((list) => (
            <section key={list.id} style={{ marginBottom: 40 }}>
              <div className="list-row">
                <div>
                  <h3>{list.name}</h3>
                  <p>{list.description}</p>
                </div>
                <span className="muted">
                  {list.count} {list.count === 1 ? "story" : "stories"}
                  {list.isPrivate ? " · Private" : ""}
                </span>
              </div>
              {list.posts.map((post) => (
                <StoryCard key={post.slug} post={post} />
              ))}
            </section>
          ))
        ) : (
          <div className="empty-state">
            <h2>No public lists yet</h2>
            <p>Lists {author.name} shares publicly will appear here.</p>
          </div>
        )
      ) : posts.length === 0 ? (
        <div className="empty-state">
          <h2>No stories yet</h2>
          <p>When {author.name} publishes, stories will appear here.</p>
        </div>
      ) : (
        posts.map((post) => <StoryCard key={post.slug} post={post} />)
      )}
    </div>
  );
}
