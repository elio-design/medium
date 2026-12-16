import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ArticleActions from "@/components/ArticleActions";
import FollowButton from "@/components/FollowButton";
import Responses from "@/components/Responses";
import StoryCard, { Avatar } from "@/components/StoryCard";
import { StarIcon } from "@/components/Icons";
import CoverArt from "@/components/CoverArt";
import { authorByUsername, postBySlug, samplePosts } from "@/lib/sample-data";
import { getDbAuthor, getDbPostBySlug } from "@/lib/db-content";
import { getCurrentUser } from "@/lib/auth-guard";
import { formatCount, formatDate, slugify } from "@/lib/utils";

// Reader pages read from PostgreSQL when configured (sample fallback
// otherwise), so they must render per-request rather than at build time.
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = (await getDbPostBySlug(slug))?.post ?? postBySlug(slug);
  if (!post) return { title: "Story not found" };
  const description = post.subtitle || post.title;
  return {
    title: post.title,
    description,
    alternates: { canonical: `/article/${post.slug}` },
    openGraph: {
      title: post.title,
      description,
      type: "article",
      url: `/article/${post.slug}`,
      publishedTime: post.publishedAt,
      authors: post.author ? [post.author.name] : undefined,
      tags: post.tags,
      images: post.coverImageUrl ? [post.coverImageUrl] : undefined,
    },
    twitter: {
      card: post.coverImageUrl ? "summary_large_image" : "summary",
      title: post.title,
      description,
      images: post.coverImageUrl ? [post.coverImageUrl] : undefined,
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const fromDb = await getDbPostBySlug(slug);
  const post = fromDb?.post ?? postBySlug(slug);
  if (!post) notFound();
  const author = post.author ?? authorByUsername(post.authorUsername);
  if (!author) notFound();
  const user = fromDb ? await getCurrentUser() : null;
  const authorState = fromDb
    ? await getDbAuthor(author.username, user?.id)
    : null;

  // Guest mode and signed-in readers get the full story, member-only
  // included; anonymous visitors see the preview + paywall prompt.
  const canReadFull = Boolean(user) || !fromDb;
  const visibleBody =
    post.memberOnly && !canReadFull ? post.body.slice(0, 2) : post.body;
  const moreFromAuthor =
    fromDb?.moreFromAuthor ??
    samplePosts.filter(
      (p) => p.authorUsername === author.username && p.slug !== post.slug,
    );

  return (
    <article className="article">
      <h1>{post.title}</h1>
      <p className="article-subtitle">{post.subtitle}</p>

      <div className="article-author-row">
        <Avatar name={author.name} color={author.color} size="md" />
        <div className="who">
          <Link href={`/author/${author.username}`}>{author.name}</Link>
          <span>
            {post.publication ? `${post.publication} · ` : ""}
            {post.readingMinutes} min read · {formatDate(post.publishedAt)}
            {post.memberOnly ? <> · <span className="member-mark"><StarIcon size={13} /></span> Member-only</> : null}
            {post.isSample !== false ? " · sample story" : ""}
          </span>
        </div>
        {authorState?.isSelf ? null : (
          <FollowButton
            targetType="user"
            targetId={author.username}
            initialFollowing={authorState?.following ?? false}
          />
        )}
      </div>

      <ArticleActions postId={post.slug} initialClaps={post.claps} commentCount={post.comments} />

      <div className="article-cover">
        {post.coverImageUrl ? (
          <Image
            src={post.coverImageUrl}
            alt={`Cover photo for ${post.title}`}
            width={1456}
            height={819}
            sizes="(max-width: 768px) 100vw, 728px"
            className="cover-photo"
            priority
          />
        ) : (
          <CoverArt seed={post.slug} title={post.title} large />
        )}
      </div>
      {post.coverImageUrl ? (
        <p className="article-cover-caption">
          Photo by {post.coverCredit ?? "Pexels"}
          {post.isSample !== false ? " · sample story" : ""}
        </p>
      ) : post.isSample !== false ? (
        <p className="article-cover-caption">Sample artwork</p>
      ) : null}

      <div className="article-body">
        {visibleBody.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>

      {post.memberOnly && !canReadFull ? (
        <div className="paywall">
          <h2>Read the rest of this story</h2>
          <p>
            This is a member-only{post.isSample !== false ? " sample" : ""} story.
            Memberships are feature-flagged off for the free launch — no
            payment is taken.
          </p>
          <Link href="/signin" className="btn btn-green">Continue as guest or sign in</Link>
        </div>
      ) : null}

      <div className="article-tags">
        {post.topics.map((topic) => (
          <Link key={topic} href={`/topic/${slugify(topic)}`} className="chip">{topic}</Link>
        ))}
        {post.tags.map((tag) => (
          <Link key={tag} href={`/search?q=${encodeURIComponent(tag)}`} className="chip">{tag}</Link>
        ))}
      </div>

      <ArticleActions postId={post.slug} initialClaps={post.claps} commentCount={post.comments} />

      <div className="author-footer">
        <Avatar name={author.name} color={author.color} size="lg" />
        <div>
          <h3>Written by {author.name}</h3>
          <p>{formatCount(author.followers)} followers · {author.bio}</p>
          {authorState?.isSelf ? null : (
            <FollowButton
              targetType="user"
              targetId={author.username}
              initialFollowing={authorState?.following ?? false}
            />
          )}
        </div>
      </div>

      <Responses postId={post.slug} />

      {moreFromAuthor.length > 0 ? (
        <section style={{ marginTop: 56 }}>
          <h2>More from {author.name}</h2>
          {moreFromAuthor.map((p) => (
            <StoryCard key={p.slug} post={p} />
          ))}
        </section>
      ) : null}
    </article>
  );
}
