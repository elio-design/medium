import Link from "next/link";
import StoryCard, { Avatar } from "@/components/StoryCard";
import { TrendingIcon } from "@/components/Icons";
import { getDbPosts, getDbTopics } from "@/lib/db-content";
import { authorByUsername, samplePosts, sampleTopics } from "@/lib/sample-data";
import { formatCount, formatDate, slugify } from "@/lib/utils";

// Reads from PostgreSQL when configured (sample fallback otherwise).
export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const [fromDb, dbTopics] = await Promise.all([getDbPosts({ limit: 20 }), getDbTopics(10)]);
  const all = fromDb ?? samplePosts;
  const trending = [...all].sort((a, b) => b.claps - a.claps).slice(0, 6);
  const latest = [...all]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 5);
  const topics = dbTopics
    ? dbTopics.map((t) => ({ name: t.name, slug: t.slug }))
    : sampleTopics.map((name) => ({ name, slug: slugify(name) }));
  const hasSample = all.some((post) => post.isSample !== false);
  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-copy">
            <h1>Human stories &amp; ideas.</h1>
            <p>
              A place to read, write, and deepen your understanding of the
              topics that matter to you.
            </p>
            <div className="hero-actions">
              <Link href="/home" className="btn hero-cta">Start reading</Link>
              <Link href="/write" className="btn btn-outline hero-cta">Start writing</Link>
            </div>
            {hasSample ? (
              <p className="hero-note">Sample stories are fictional and labeled while Inkwell is in development.</p>
            ) : null}
          </div>
          <div className="hero-art" aria-hidden="true">
            <span className="hero-art-glyph">Aa</span>
            <span className="hero-art-line" />
            <span className="hero-art-line short" />
            <span className="hero-art-line" />
          </div>
        </div>
      </section>

      <section className="landing-section">
        <h2 className="landing-heading">
          <TrendingIcon size={20} /> Trending on Inkwell
        </h2>
        {trending.length === 0 ? (
          <div className="empty-state">
            <h2>No stories yet</h2>
            <p>Published stories will appear here.</p>
          </div>
        ) : (
          <ol className="trending-list">
            {trending.map((post, index) => {
              const author = post.author ?? authorByUsername(post.authorUsername);
              return (
                <li key={post.slug} className="trending-item">
                  <span className="trending-rank" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="trending-body">
                    {author ? (
                      <p className="story-byline">
                        <Avatar name={author.name} color={author.color} />
                        <Link href={`/author/${author.username}`}>{author.name}</Link>
                        {post.publication ? <span className="muted">in {post.publication}</span> : null}
                      </p>
                    ) : null}
                    <Link href={`/article/${post.slug}`} className="trending-title">
                      {post.title}
                    </Link>
                    <p className="story-meta">
                      <span>{formatDate(post.publishedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.readingMinutes} min read</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatCount(post.claps)} claps</span>
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="landing-section landing-feed">
        <div className="landing-feed-main">
          <h2 className="landing-heading">Latest stories</h2>
          {latest.map((post) => (
            <StoryCard key={post.slug} post={post} />
          ))}
          <Link href="/home" className="btn btn-outline" style={{ marginTop: 28 }}>
            See more stories
          </Link>
        </div>
        <aside className="landing-rail" aria-label="Discover topics">
          <h3>Discover more of what matters to you</h3>
          <div className="chip-row">
            {topics.map((topic) => (
              <Link key={topic.slug} href={`/topic/${topic.slug}`} className="chip">
                {topic.name}
              </Link>
            ))}
          </div>
          <p className="rail-note" style={{ marginTop: 24 }}>
            Follow topics and writers, save stories to your library, and pick
            up exactly where you left off.
          </p>
        </aside>
      </section>
    </>
  );
}
