import Link from "next/link";
import { authorByUsername, type SamplePost } from "@/lib/sample-data";
import { formatCount, formatDate, initials } from "@/lib/utils";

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
        <p className="story-meta">
          {post.memberOnly ? <span title="Member-only story" aria-label="Member-only">★ </span> : null}
          {formatDate(post.publishedAt)} · {post.readingMinutes} min read · 👏 {formatCount(post.claps)} · 💬 {post.comments}
        </p>
      </div>
      <Link href={`/article/${post.slug}`} className="story-cover" style={{ background: post.cover }} aria-hidden="true" tabIndex={-1} />
    </article>
  );
}
