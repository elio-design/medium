import Link from "next/link";
import { authorByUsername, type SamplePost } from "@/lib/sample-data";
import { formatCount, formatDate, initials, slugify } from "@/lib/utils";
import { BookmarkIcon, ClapIcon, CommentIcon, MoreIcon, StarIcon } from "./Icons";

export function Avatar({
  name,
  color,
  size = "sm",
}: {
  name: string;
  color?: string;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <span
      className={`avatar avatar-${size}${color ? "" : " avatar-neutral"}`}
      style={color ? { background: color } : undefined}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export default function StoryCard({ post }: { post: SamplePost }) {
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
          {post.isSample !== false ? <span className="sample-tag">sample</span> : null}
        </p>
        <Link href={`/article/${post.slug}`} className="story-title-link">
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
      <Link href={`/article/${post.slug}`} className="story-cover" style={{ background: post.cover }} aria-hidden="true" tabIndex={-1}>
        <span className="cover-glyph">{post.title.charAt(0)}</span>
      </Link>
    </article>
  );
}
