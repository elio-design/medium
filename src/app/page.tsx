import Link from "next/link";
import StoryCard from "@/components/StoryCard";
import { getDbPosts, getDbTopics } from "@/lib/db-content";
import { samplePosts, sampleTopics } from "@/lib/sample-data";
import { slugify } from "@/lib/utils";

// Reads from PostgreSQL when configured (sample fallback otherwise).
export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const [fromDb, dbTopics] = await Promise.all([getDbPosts({ limit: 20 }), getDbTopics(10)]);
  const trending = [...(fromDb ?? samplePosts)]
    .sort((a, b) => b.claps - a.claps)
    .slice(0, 6);
  const topics = dbTopics
    ? dbTopics.map((t) => ({ name: t.name, slug: t.slug }))
    : sampleTopics.map((name) => ({ name, slug: slugify(name) }));
  const hasSample = trending.some((post) => post.isSample !== false);
  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <h1>Stories worth your time.</h1>
          <p>
            A place to read, write, and deepen your understanding of the
            topics that matter to you.
          </p>
          <Link href="/home" className="btn">Start reading</Link>
        </div>
      </section>
      <section className="landing-section">
        <h2>Trending on Inkwell</h2>
        {trending.length === 0 ? (
          <div className="empty-state">
            <h2>No stories yet</h2>
            <p>Published stories will appear here.</p>
          </div>
        ) : (
          <div className="trending-grid">
            {trending.map((post) => (
              <StoryCard key={post.slug} post={post} />
            ))}
          </div>
        )}
        <h2 style={{ marginTop: 48 }}>Explore topics</h2>
        <div className="chip-row">
          {topics.map((topic) => (
            <Link key={topic.slug} href={`/topic/${topic.slug}`} className="chip">
              {topic.name}
            </Link>
          ))}
        </div>
        {hasSample ? (
          <p className="muted" style={{ marginTop: 32 }}>
            Sample stories are fictional and labeled while the platform is in development.
          </p>
        ) : null}
      </section>
    </>
  );
}
