import Link from "next/link";
import { getCurrentUser } from "@/lib/auth-guard";
import { getDbRightRail } from "@/lib/db-content";
import { authorByUsername, sampleAuthors, samplePosts, sampleTopics } from "@/lib/sample-data";
import { formatCount, slugify } from "@/lib/utils";
import { Avatar } from "./StoryCard";
import FollowButton from "./FollowButton";

// Server component: reads recommendations from PostgreSQL when configured,
// labeled sample fallback otherwise.
export default async function RightRail() {
  const user = await getCurrentUser();
  const fromDb = await getDbRightRail(user?.id);

  const staffPicks = fromDb ? fromDb.staffPicks : samplePosts.slice(0, 3);
  const topics = fromDb
    ? fromDb.topics.map((t) => ({ name: t.name, slug: t.slug }))
    : sampleTopics.slice(0, 7).map((name) => ({ name, slug: slugify(name) }));
  const authors = fromDb
    ? fromDb.authors
    : sampleAuthors.slice(0, 4).map((a) => ({ ...a, following: false }));

  return (
    <aside className="right-rail" aria-label="Recommendations">
      <section className="rail-write-card">
        <h3>Just start writing</h3>
        <p className="rail-note">
          Drafts autosave as you type. Publish when it feels true.
        </p>
        <Link href="/write" className="btn btn-sm">Write a story</Link>
      </section>
      <section>
        <h3>Staff picks{fromDb ? "" : " · sample"}</h3>
        {staffPicks.length === 0 ? (
          <p className="rail-note">No stories yet.</p>
        ) : (
          staffPicks.map((post) => {
            const author = post.author ?? authorByUsername(post.authorUsername);
            return (
              <div key={post.slug} className="rail-pick-block">
                {author ? (
                  <p className="story-byline rail-byline">
                    <Avatar name={author.name} color={author.color} />
                    <Link href={`/author/${author.username}`}>{author.name}</Link>
                  </p>
                ) : null}
                <p className="rail-pick">
                  <Link href={`/article/${post.slug}`}>{post.title}</Link>
                </p>
              </div>
            );
          })
        )}
        <Link href="/home" className="rail-more">See the full list</Link>
      </section>
      <section>
        <h3>Recommended topics</h3>
        <div className="chip-row">
          {topics.map((topic) => (
            <Link key={topic.slug} href={`/topic/${topic.slug}`} className="chip">{topic.name}</Link>
          ))}
        </div>
      </section>
      <section>
        <h3>Who to follow</h3>
        {authors.length === 0 ? (
          <p className="rail-note">No writers yet.</p>
        ) : (
          authors.map((author) => (
            <div key={author.username} className="rail-author">
              <Avatar name={author.name} color={author.color} size="md" />
              <div className="rail-author-text">
                <Link href={`/author/${author.username}`}>{author.name}</Link>
                <span>{formatCount(author.followers)} followers{author.isSample ? " · sample" : ""}</span>
              </div>
              <FollowButton targetType="user" targetId={author.username} initialFollowing={author.following} />
            </div>
          ))
        )}
      </section>
      <section>
        <h3>Reading list</h3>
        <p className="rail-note">
          Click the bookmark on any story to save it to your library for later.
        </p>
        <Link href="/library" className="rail-more">Open your library</Link>
      </section>
    </aside>
  );
}
