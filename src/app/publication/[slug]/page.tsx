import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import FollowButton from "@/components/FollowButton";
import SubscribePanel from "@/components/SubscribePanel";
import StoryCard, { Avatar } from "@/components/StoryCard";
import { getCurrentUser } from "@/lib/auth-guard";
import { getDbPublication } from "@/lib/db-content";
import { samplePosts, samplePublications } from "@/lib/sample-data";
import { formatCount, priceLabel } from "@/lib/utils";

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
  const sample = samplePublications.find((p) => p.slug === slug);
  return { title: sample ? sample.name : "Publication not found", description: sample?.description };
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
    const sample = samplePublications.find((p) => p.slug === slug);
    if (!sample) notFound();
    const posts = samplePosts.filter((p) => p.publication === sample.name);
    return (
      <div className="page">
        {sample.coverImageUrl ? <div className="pub-hero-cover"><Image src={sample.coverImageUrl} alt="" width={1200} height={480} sizes="(max-width: 768px) 100vw, 800px" className="cover-photo" priority /></div> : null}
        <p className="muted">Publication · {sample.category} · sample <span className={sample.isPremium ? "badge badge-premium" : "badge"}>{sample.isPremium ? `Premium · ${priceLabel(sample.monthlyPriceCents)}/mo` : "Free"}</span></p>
        <h1>{sample.name}</h1>
        <p className="page-lede">{sample.description}</p>
        <p className="profile-stats">{formatCount(sample.followers)} followers</p>
        <FollowButton targetType="publication" targetId={sample.slug} />
        <SubscribePanel targetType="publication" targetId={sample.slug} name={sample.name} monthlyPriceCents={sample.monthlyPriceCents} yearlyPriceCents={sample.yearlyPriceCents} />
        <div style={{ marginTop: 24 }}>
          {posts.map((post) => (
            <StoryCard key={post.slug} post={post} />
          ))}
        </div>
      </div>
    );
  }

  const { publication, posts, members } = fromDb;
  const viewerMember = user ? members.find((m) => m.id === user.id) : undefined;
  const canManage = Boolean(user && (publication.ownerId === user.id || viewerMember?.role === "OWNER" || viewerMember?.role === "EDITOR"));
  return (
    <div className="page">
      {publication.coverUrl ? <div className="pub-hero-cover"><Image src={publication.coverUrl} alt="" width={1200} height={480} sizes="(max-width: 768px) 100vw, 800px" className="cover-photo" priority /></div> : null}
      <p className="muted">Publication{publication.category ? ` · ${publication.category}` : ""}{publication.isSample ? " · sample" : ""} <span className={publication.isPremium ? "badge badge-premium" : "badge"}>{publication.isPremium ? `Premium · ${priceLabel(publication.monthlyPriceCents)}/mo` : "Free"}</span></p>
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
      {canManage ? <p><Link href={`/publication/${publication.slug}/settings`} className="btn btn-outline btn-sm">Manage publication &amp; submissions</Link></p> : null}
      <SubscribePanel targetType="publication" targetId={publication.slug} name={publication.name} monthlyPriceCents={publication.monthlyPriceCents} yearlyPriceCents={publication.yearlyPriceCents} />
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
