import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import FollowButton from "@/components/FollowButton";
import StoryCard, { Avatar } from "@/components/StoryCard";
import { getCurrentUser } from "@/lib/auth-guard";
import { getDbPublication } from "@/lib/db-content";
import { samplePosts, samplePublication } from "@/lib/sample-data";
import { formatCount } from "@/lib/utils";

// Reads from PostgreSQL when configured (sample fallback otherwise).
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const fromDb = await getDbPublication(slug);
  if (fromDb) {
    return { title: fromDb.publication.name, description: fromDb.publication.description };
  }
  return {
    title: slug === samplePublication.slug ? samplePublication.name : "Publication not found",
  };
}

export default async function PublicationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const fromDb = await getDbPublication(slug, user?.id);

  if (!fromDb) {
    // No database configured: labeled sample fallback.
    if (slug !== samplePublication.slug) notFound();
    const posts = samplePosts.filter((p) => p.publication === samplePublication.name);
    return (
      <div className="page">
        <p className="muted">Publication · sample</p>
        <h1>{samplePublication.name}</h1>
        <p className="page-lede">{samplePublication.description}</p>
        <p className="profile-stats">{formatCount(samplePublication.followers)} followers</p>
        <FollowButton targetType="publication" targetId={samplePublication.slug} />
        <div style={{ marginTop: 24 }}>
          {posts.map((post) => (
            <StoryCard key={post.slug} post={post} />
          ))}
        </div>
      </div>
    );
  }

  const { publication, posts, members } = fromDb;
  return (
    <div className="page">
      <p className="muted">Publication{publication.isSample ? " · sample" : ""}</p>
      <h1>{publication.name}</h1>
      <p className="page-lede">{publication.description}</p>
      <p className="profile-stats">
        {formatCount(publication.followers)} followers · {members.length}{" "}
        {members.length === 1 ? "writer" : "writers"}
      </p>
      <FollowButton
        targetType="publication"
        targetId={publication.slug}
        initialFollowing={publication.following}
      />
      <div style={{ marginTop: 24 }}>
        {posts.length === 0 ? (
          <div className="empty-state">
            <h2>No stories yet</h2>
            <p>Stories from {publication.name} will appear here as writers publish.</p>
          </div>
        ) : (
          posts.map((post) => <StoryCard key={post.slug} post={post} />)
        )}
      </div>

      {members.length > 0 ? (
        <section style={{ marginTop: 48 }}>
          <h2>Writers</h2>
          {members.map((member) => (
            <div key={member.username} className="list-row">
              <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <Avatar name={member.name} color={member.color} size="md" />
                <div>
                  <h3>
                    <Link href={`/author/${member.username}`}>{member.name}</Link>
                  </h3>
                  <p>
                    {member.role.toLowerCase()} · {formatCount(member.followers)} followers
                    {member.isSample ? " · sample author" : ""}
                  </p>
                </div>
              </div>
              <FollowButton
                targetType="user"
                targetId={member.username}
                initialFollowing={member.following}
              />
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}
