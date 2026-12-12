import Link from "next/link";
import type { Metadata } from "next";
import FollowButton from "@/components/FollowButton";
import StoryCard, { Avatar } from "@/components/StoryCard";
import { getCurrentUser } from "@/lib/auth-guard";
import { searchDb } from "@/lib/db-content";
import {
  sampleAuthors,
  samplePosts,
  samplePublication,
  sampleTopics,
} from "@/lib/sample-data";
import { formatCount, slugify } from "@/lib/utils";

export const metadata: Metadata = { title: "Search" };

// Reads from PostgreSQL when configured (sample fallback otherwise).
export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string }>;
}) {
  const { q = "", type = "stories" } = await searchParams;
  const query = q.trim();
  const user = await getCurrentUser();
  const fromDb = await searchDb(query.slice(0, 120), user?.id);

  const tabs = [
    { key: "stories", label: "Stories" },
    { key: "people", label: "People" },
    { key: "publications", label: "Publications" },
    { key: "topics", label: "Topics" },
  ];

  let body: React.ReactNode;
  if (fromDb) {
    body =
      type === "people" ? (
        fromDb.people.length === 0 ? (
          <Empty q={q} />
        ) : (
          fromDb.people.map((author) => (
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
                    {author.bio ? ` · ${author.bio}` : ""}
                  </p>
                </div>
              </div>
              <FollowButton
                targetType="user"
                targetId={author.username}
                initialFollowing={author.following}
              />
            </div>
          ))
        )
      ) : type === "topics" ? (
        fromDb.topics.length === 0 ? (
          <Empty q={q} />
        ) : (
          fromDb.topics.map((topic) => (
            <div key={topic.slug} className="list-row">
              <div>
                <h3>
                  <Link href={`/topic/${topic.slug}`}>{topic.name}</Link>
                </h3>
                <p>
                  {formatCount(topic.followers)} followers · {formatCount(topic.posts)}{" "}
                  {topic.posts === 1 ? "story" : "stories"}
                </p>
              </div>
              <FollowButton
                targetType="topic"
                targetId={topic.slug}
                initialFollowing={topic.following}
              />
            </div>
          ))
        )
      ) : type === "publications" ? (
        fromDb.publications.length === 0 ? (
          <Empty q={q} />
        ) : (
          fromDb.publications.map((pub) => (
            <div key={pub.slug} className="list-row">
              <div>
                <h3>
                  <Link href={`/publication/${pub.slug}`}>{pub.name}</Link>
                </h3>
                <p>
                  {pub.description} · {formatCount(pub.followers)} followers
                  {pub.isSample ? " · sample" : ""}
                </p>
              </div>
              <FollowButton
                targetType="publication"
                targetId={pub.slug}
                initialFollowing={pub.following}
              />
            </div>
          ))
        )
      ) : fromDb.stories.length === 0 ? (
        <Empty q={q} />
      ) : (
        fromDb.stories.map((post) => <StoryCard key={post.slug} post={post} />)
      );
  } else {
    // No database configured: labeled sample fallback.
    const lower = query.toLowerCase();
    const matches = (text: string) => !lower || text.toLowerCase().includes(lower);
    const stories = samplePosts.filter(
      (p) =>
        matches(p.title) ||
        matches(p.subtitle) ||
        p.topics.some(matches) ||
        p.tags.some(matches),
    );
    const people = sampleAuthors.filter((a) => matches(a.name) || matches(a.bio));
    const topics = sampleTopics.filter(matches);
    const publications = matches(samplePublication.name) ? [samplePublication] : [];

    body =
      type === "people" ? (
        people.length === 0 ? (
          <Empty q={q} />
        ) : (
          people.map((author) => (
            <div key={author.username} className="list-row">
              <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <Avatar name={author.name} color={author.color} size="md" />
                <div>
                  <h3>
                    <Link href={`/author/${author.username}`}>{author.name}</Link>
                  </h3>
                  <p>{formatCount(author.followers)} followers · sample author</p>
                </div>
              </div>
              <FollowButton targetType="user" targetId={author.username} />
            </div>
          ))
        )
      ) : type === "topics" ? (
        topics.length === 0 ? (
          <Empty q={q} />
        ) : (
          <div className="chip-row">
            {topics.map((topic) => (
              <Link key={topic} href={`/topic/${slugify(topic)}`} className="chip">
                {topic}
              </Link>
            ))}
          </div>
        )
      ) : type === "publications" ? (
        publications.length === 0 ? (
          <Empty q={q} />
        ) : (
          publications.map((pub) => (
            <div key={pub.slug} className="list-row">
              <div>
                <h3>
                  <Link href={`/publication/${pub.slug}`}>{pub.name}</Link>
                </h3>
                <p>{pub.description} · sample</p>
              </div>
              <FollowButton targetType="publication" targetId={pub.slug} />
            </div>
          ))
        )
      ) : stories.length === 0 ? (
        <Empty q={q} />
      ) : (
        stories.map((post) => <StoryCard key={post.slug} post={post} />)
      );
  }

  return (
    <div className="page">
      <h1>{query ? `Results for “${q}”` : "Explore Inkwell"}</h1>
      {!fromDb ? <p className="page-lede">Sample results — no database configured.</p> : null}
      <form action="/search" role="search" style={{ margin: "24px 0" }}>
        <label className="sr-only" htmlFor="search-input">
          Search
        </label>
        <input
          id="search-input"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={120}
          placeholder="Search stories, people, topics…"
          style={{
            width: "100%",
            padding: "14px 20px",
            fontSize: 17,
            border: "1px solid var(--line)",
            borderRadius: 999,
          }}
        />
      </form>
      <nav className="tabs" aria-label="Search type">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/search?q=${encodeURIComponent(q)}&type=${t.key}`}
            className={type === t.key ? "active" : ""}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {body}
    </div>
  );
}

function Empty({ q }: { q: string }) {
  return (
    <div className="empty-state">
      <h2>No results{q ? ` for “${q}”` : ""}</h2>
      <p>Try a different search, or explore topics from the home feed.</p>
      <Link href="/home" className="btn btn-green">
        Go to your feed
      </Link>
    </div>
  );
}
