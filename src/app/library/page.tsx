import Link from "next/link";
import type { Metadata } from "next";
import StoryCard from "@/components/StoryCard";
import { getCurrentUser } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getDbLibrary } from "@/lib/db-content";
import { sampleLists, samplePosts } from "@/lib/sample-data";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Your library" };

// Account-scoped: reads the signed-in user's rows when a DB is configured.
export const dynamic = "force-dynamic";

function Tabs({ tab }: { tab: string }) {
  return (
    <nav className="tabs" aria-label="Library">
      <Link href="/library" className={tab === "saved" ? "active" : ""}>
        Saved stories
      </Link>
      <Link href="/library?tab=lists" className={tab === "lists" ? "active" : ""}>
        Lists
      </Link>
      <Link href="/library?tab=history" className={tab === "history" ? "active" : ""}>
        Reading history
      </Link>
      <Link href="/library?tab=highlights" className={tab === "highlights" ? "active" : ""}>
        Highlights
      </Link>
    </nav>
  );
}

function SignInPrompt({ what }: { what: string }) {
  return (
    <div className="empty-state">
      <h2>Sign in to see {what}</h2>
      <p>Your saved stories, lists, history, and highlights are private to your account.</p>
      <Link href="/signin" className="btn btn-green">
        Sign in
      </Link>
    </div>
  );
}

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab = "saved" } = await searchParams;
  const dbConfigured = getDb() !== null;
  const user = dbConfigured ? await getCurrentUser() : null;
  const library = user ? await getDbLibrary(user.id) : null;

  if (dbConfigured && !library) {
    return (
      <div className="page">
        <h1>Your library</h1>
        <Tabs tab={tab} />
        <SignInPrompt what="your library" />
      </div>
    );
  }

  if (!library) {
    // No database configured: labeled sample fallback.
    const saved = samplePosts.slice(0, 3);
    const history = samplePosts.slice(3, 5);
    return (
      <div className="page">
        <h1>Your library</h1>
        <p className="page-lede">
          Sample account preview — saved stories, lists, and reading history.
        </p>
        <Tabs tab={tab} />
        {tab === "lists" ? (
          sampleLists.map((list) => (
            <div key={list.name} className="list-row">
              <div>
                <h3>{list.name}</h3>
                <p>{list.description}</p>
              </div>
              <span className="muted">
                {list.count} stories{list.isPrivate ? " · Private" : ""}
              </span>
            </div>
          ))
        ) : tab === "history" ? (
          history.map((post) => <StoryCard key={post.slug} post={post} />)
        ) : tab === "highlights" ? (
          <div className="empty-state">
            <h2>No highlights yet</h2>
            <p>Select text in any story to save a highlight and a private note.</p>
            <Link href="/home" className="btn btn-green">
              Find a story
            </Link>
          </div>
        ) : (
          saved.map((post) => <StoryCard key={post.slug} post={post} />)
        )}
      </div>
    );
  }

  return (
    <div className="page">
      <h1>Your library</h1>
      <p className="page-lede">Saved stories, lists, reading history, and highlights.</p>
      <Tabs tab={tab} />
      {tab === "lists" ? (
        library.lists.length === 0 ? (
          <div className="empty-state">
            <h2>No lists yet</h2>
            <p>Lists you create will appear here.</p>
          </div>
        ) : (
          library.lists.map((list) => (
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
        )
      ) : tab === "history" ? (
        library.history.length === 0 ? (
          <div className="empty-state">
            <h2>No reading history yet</h2>
            <p>Stories you read will appear here.</p>
            <Link href="/home" className="btn btn-green">
              Find a story
            </Link>
          </div>
        ) : (
          library.history.map(({ post, progress, lastReadAt }) => (
            <div key={post.slug}>
              <StoryCard post={post} />
              <p className="muted" style={{ marginTop: -12 }}>
                {Math.round(Math.min(Math.max(progress, 0), 1) * 100)}% read · last read{" "}
                {formatDate(lastReadAt)}
              </p>
            </div>
          ))
        )
      ) : tab === "highlights" ? (
        library.highlights.length === 0 ? (
          <div className="empty-state">
            <h2>No highlights yet</h2>
            <p>Select text in any story to save a highlight and a private note.</p>
            <Link href="/home" className="btn btn-green">
              Find a story
            </Link>
          </div>
        ) : (
          library.highlights.map((highlight) => (
            <article key={highlight.id} className="response">
              <blockquote style={{ margin: 0 }}>“{highlight.quote}”</blockquote>
              {highlight.note ? <p>{highlight.note}</p> : null}
              <p className="story-meta">
                From <Link href={`/article/${highlight.postSlug}`}>{highlight.postTitle}</Link>{" "}
                · {formatDate(highlight.createdAt)}
              </p>
            </article>
          ))
        )
      ) : library.saved.length === 0 ? (
        <div className="empty-state">
          <h2>No saved stories yet</h2>
          <p>Click the bookmark on any story to save it here for later.</p>
          <Link href="/home" className="btn btn-green">
            Find a story
          </Link>
        </div>
      ) : (
        library.saved.map((post) => <StoryCard key={post.slug} post={post} />)
      )}
    </div>
  );
}
