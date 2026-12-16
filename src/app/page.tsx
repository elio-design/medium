import Link from "next/link";
import GuestButton from "@/components/GuestButton";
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
    .slice(0, 8);
  const topics = dbTopics
    ? dbTopics.map((t) => ({ name: t.name, slug: t.slug }))
    : sampleTopics.map((name) => ({ name, slug: slugify(name) }));
  const hasSample = all.some((post) => post.isSample !== false);
  // Mann's rotating hero: one of three clean designs per visit.
  const heroVariant = Math.floor(Math.random() * 3) + 1;
  const heroCopy = [
    { title: "Where ideas find readers", sub: "A place to read, write, and deepen your understanding of the topics that matter to you." },
    { title: "Stories worth your time", sub: "Independent writers and publications, publishing work that respects your time." },
    { title: "Read deeply. Write honestly.", sub: "Follow writers and publications, save what matters, and publish your own work." },
  ][heroVariant - 1];
  return (
    <>
      <section className={`hero landing-hero hero-v${heroVariant}`}>
        <div className="hero-inner">
          <div className="hero-copy">
            <h1>{heroCopy.title}</h1>
            <p>{heroCopy.sub}</p>
            <div className="hero-actions">
              <Link href="/home" className="btn hero-cta">Start reading</Link>
              <GuestButton className="btn btn-outline hero-cta hero-guest" />
            </div>
            {hasSample ? (
              <p className="hero-note">Sample stories are fictional and labeled while Inkwell is in development.</p>
            ) : null}
          </div>
          <div className="hero-art" aria-hidden="true">
            <svg viewBox="0 0 520 560" role="presentation" focusable="false">
              <g fill="#1faa1a">
                {[0, 72, 144, 216, 288].map((deg) => (
                  <ellipse key={deg} cx="330" cy="105" rx="58" ry="92" transform={`rotate(${deg} 330 165)`} />
                ))}
              </g>
              <circle cx="330" cy="165" r="26" fill="#0a0a0a" />
              <g stroke="#f5f5f5" strokeWidth="1.4" fill="none" opacity=".85">
                <path d="M330 165 L470 90 L470 330 L360 330 Z" />
                <path d="M330 165 L470 330 M360 330 L470 90" strokeDasharray="3 6" />
                <circle cx="470" cy="90" r="4" fill="#f5f5f5" />
                <circle cx="360" cy="330" r="4" fill="#f5f5f5" />
              </g>
              <rect x="300" y="330" width="220" height="190" fill="#1faa1a" />
              <path d="M335 455 q70-95 150-70 l28-14 q10 18-8 26 l-34 16 q-60 62-118 58 l-42 18 24-34z" fill="#0a0a0a" />
              <g fill="#fff">
                {[[70,420],[130,380],[190,450],[250,400],[105,500],[215,520],[430,380],[385,470]].map(([x,y]) => (
                  <path key={`${x}-${y}`} d={`M${x} ${y-9} l2.5 6.5 6.5 2.5-6.5 2.5L${x} ${y+9}l-2.5-6.5L${x-9} ${y}l6.5-2.5z`} />
                ))}
              </g>
              <path d="M60 520 L300 430" stroke="#fff" strokeDasharray="2 7" fill="none" />
            </svg>
          </div>
        </div>
        <nav className="hero-footer" aria-label="Footer">
          <Link href="/legal/terms">Help</Link><Link href="/publications">Publications</Link>
          <Link href="/legal/terms">About</Link><Link href="/write">Write</Link>
          <Link href="/legal/privacy">Privacy</Link><Link href="/legal/rules">Rules</Link>
          <Link href="/legal/terms">Terms</Link><Link href="/settings">Settings</Link>
        </nav>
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
          {latest.map((post, index) => (
            <StoryCard key={post.slug} post={post} priority={index < 2} />
          ))}
          <Link href="/publications" className="btn btn-outline" style={{ marginTop: 28, marginRight: 12 }}>Browse publications</Link>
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
