import Image from "next/image";
import Link from "next/link";
import { authorByUsername, type SamplePost } from "@/lib/sample-data";
import { formatCount, formatDate, initials, slugify } from "@/lib/utils";
import { BookmarkIcon, ClapIcon, CommentIcon, MoreIcon, StarIcon } from "./Icons";
import CoverArt from "./CoverArt";

export function Avatar({
  name,
  color,
  size = "sm",
}: {
  name: string;
  color?: string;
  size?: "sm" | "md" | "lg";
}) {
  void color; // Clean design: neutral avatars, no per-author colours.
  return (
    <span className={`avatar avatar-${size} avatar-neutral`} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

// Neutral blur placeholder while the Pexels CDN photo streams in.
const COVER_BLUR =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==";

export default function StoryCard({
  post,
  priority = false,
}: {
  post: SamplePost;
  /** First cards above the fold: load cover eagerly (LCP). */
  priority?: boolean;
}) {
  const author = post.author ?? authorByUsername(post.authorUsername);
  if (!author) return null;
  return (
    <article className="story-card">
      <div className="story-main">
        <p className="story-byline">
          <Avatar name={author.name} color={author.color} />
          <Link href={`/author/${author.username}`}>{author.name}</Link>
          {post.publication ? (
            <>
              <span aria-hidden="true"> in </span>
              <Link href={`/publication/${post.publicationSlug ?? "the-workshop"}`}>{post.publication}</Link>
            </>
          ) : null}
          {post.isSample !== false ? <span className="sample-tag">· sample</span> : null}
        </p>
        <Link href={`/article/${post.slug}`} className="story-title-link" prefetch>
          <h2>{post.title}</h2>
          <p className="story-subtitle">{post.subtitle}</p>
        </Link>
        <div className="story-meta">
          {post.memberOnly ? (
            <span className="member-mark" title="Member-only story">
              <StarIcon size={13} />
              <span className="sr-only">Member-only</span>
            </span>
          ) : null}
          <span>{formatDate(post.publishedAt)}</span>
          <span aria-hidden="true">·</span>
          <span>{post.readingMinutes} min read</span>
          <span className="meta-stat" aria-label={`${formatCount(post.claps)} claps`}>
            <ClapIcon size={18} /> {formatCount(post.claps)}
          </span>
          <span className="meta-stat" aria-label={`${post.comments} responses`}>
            <CommentIcon size={17} /> {post.comments}
          </span>
          <span className="story-meta-spacer" />
          {post.topics[0] ? (
            <Link href={`/topic/${slugify(post.topics[0])}`} className="meta-topic">
              {post.topics[0]}
            </Link>
          ) : null}
          <Link href="/library" className="meta-icon-link" aria-label="Save to your library">
            <BookmarkIcon size={19} />
          </Link>
          <Link href={`/article/${post.slug}`} className="meta-icon-link" aria-label={`More about ${post.title}`}>
            <MoreIcon size={19} />
          </Link>
        </div>
      </div>
      <Link href={`/article/${post.slug}`} className="story-cover" aria-hidden="true" tabIndex={-1} prefetch>
        {post.coverImageUrl ? (
          <Image
            src={post.coverImageUrl}
            alt=""
            width={320}
            height={214}
            sizes="(max-width: 640px) 96px, (max-width: 1024px) 128px, 160px"
            className="cover-photo"
            placeholder="blur"
            blurDataURL={COVER_BLUR}
            priority={priority}
            loading={priority ? undefined : "lazy"}
          />
        ) : (
          <CoverArt seed={post.slug} title={post.title} />
        )}
      </Link>
    </article>
  );
}
