import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ModerationActions from "@/components/ModerationActions";
import { getCurrentUser } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getModerationQueue, isAdminRole } from "@/lib/moderation";
import { moderationQuerySchema } from "@/lib/validation";

export const metadata: Metadata = {
  title: "Moderation",
  robots: { index: false, follow: false },
};

// Admin-only, account-scoped: never statically rendered or cached.
export const dynamic = "force-dynamic";

const STATUS_FILTERS = ["OPEN", "REVIEWING", "RESOLVED", "DISMISSED", "ALL"] as const;
const TYPE_FILTERS = ["ALL", "POST", "COMMENT", "USER", "PUBLICATION"] as const;

function filterHref(status: string, type: string) {
  const params = new URLSearchParams();
  if (status !== "OPEN") params.set("status", status);
  if (type !== "ALL") params.set("type", type);
  const query = params.toString();
  return query ? `/admin/moderation?${query}` : "/admin/moderation";
}

/**
 * Moderation queue. Gated server-side by the ADMIN role on the database
 * user row: signed-out visitors get a sign-in prompt, signed-in
 * non-admins get a 404, and no report data is rendered for either.
 * Without a database there is no queue — no fake moderation data.
 */
export default async function ModerationPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; type?: string }>;
}) {
  const dbConfigured = getDb() !== null;

  if (!dbConfigured) {
    return (
      <div className="page page-narrow">
        <h1>Moderation</h1>
        <div className="empty-state">
          <h2>Moderation needs a database</h2>
          <p>
            Reports live in PostgreSQL. Configure DATABASE_URL and sign in
            with an admin account to review the queue — there is no sample
            moderation data.
          </p>
          <Link href="/home" className="btn btn-green">
            Go to your feed
          </Link>
        </div>
      </div>
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="page page-narrow">
        <h1>Moderation</h1>
        <div className="empty-state">
          <h2>Sign in to moderate</h2>
          <p>The report queue is available to admin accounts only.</p>
          <Link href="/signin" className="btn btn-green">
            Sign in
          </Link>
        </div>
      </div>
    );
  }
  if (!isAdminRole(user.role)) notFound();

  const params = await searchParams;
  const parsed = moderationQuerySchema.safeParse({
    status: params.status ?? undefined,
    type: params.type ?? undefined,
  });
  const filters = parsed.success
    ? parsed.data
    : { status: "OPEN" as const, type: "ALL" as const };
  const queue = await getModerationQueue(filters);
  const items = queue?.items ?? [];
  const counts = queue?.counts;

  return (
    <div className="page">
      <h1>Moderation</h1>
      <p className="page-lede">
        Review reports, hide content, and suspend accounts. Every action
        is written to the audit log.
      </p>
      {counts ? (
        <p className="mod-counts" role="status">
          {counts.OPEN} open · {counts.REVIEWING} reviewing ·{" "}
          {counts.RESOLVED} resolved · {counts.DISMISSED} dismissed
        </p>
      ) : null}

      <nav className="mod-filters" aria-label="Filter by status">
        {STATUS_FILTERS.map((status) => (
          <Link
            key={status}
            href={filterHref(status, filters.type)}
            className={`chip${filters.status === status ? " chip-selected" : ""}`}
            aria-current={filters.status === status ? "page" : undefined}
          >
            {status === "ALL" ? "All statuses" : status.charAt(0) + status.slice(1).toLowerCase()}
          </Link>
        ))}
      </nav>
      <nav className="mod-filters" aria-label="Filter by type">
        {TYPE_FILTERS.map((type) => (
          <Link
            key={type}
            href={filterHref(filters.status, type)}
            className={`chip${filters.type === type ? " chip-selected" : ""}`}
            aria-current={filters.type === type ? "page" : undefined}
          >
            {type === "ALL" ? "All types" : type.charAt(0) + type.slice(1).toLowerCase() + "s"}
          </Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <div className="empty-state">
          <h2>Nothing in this queue</h2>
          <p>
            No {filters.status === "ALL" ? "" : `${filters.status.toLowerCase()} `}
            reports{filterTypeLabel(filters.type)} right now. New reports
            from readers will appear here.
          </p>
        </div>
      ) : (
        items.map((item) => (
          <article key={item.id} className="report-card">
            <div className="report-head">
              <h2>{item.targetTitle}</h2>
              <span className={`status-pill status-${item.status.toLowerCase()}`}>
                {item.status}
              </span>
              {item.targetRemoved ? (
                <span className="status-pill">Removed / suspended</span>
              ) : null}
            </div>
            <p className="report-meta">
              {item.targetType.toLowerCase()} report · reason: {item.reason} ·
              reported by {item.reporter.name}
              {item.reporter.username ? ` (@${item.reporter.username})` : ""} ·{" "}
              {new Date(item.createdAt).toLocaleString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })}
              {item.targetAuthor
                ? ` · author: ${item.targetAuthor.name}${item.targetAuthor.username ? ` (@${item.targetAuthor.username})` : ""}`
                : ""}
            </p>
            {item.details ? <p className="report-meta">Details: {item.details}</p> : null}
            {item.targetExcerpt ? (
              <blockquote className="report-excerpt">{item.targetExcerpt}</blockquote>
            ) : null}
            <p className="report-meta">
              {item.targetHref ? (
                <Link href={item.targetHref}>View reported content</Link>
              ) : null}
              {item.targetAuthor?.username ? (
                <>
                  {item.targetHref ? " · " : ""}
                  <Link href={`/author/${item.targetAuthor.username}`}>
                    View author profile
                  </Link>
                </>
              ) : null}
            </p>
            <ModerationActions
              reportId={item.id}
              status={item.status}
              targetType={item.targetType}
              targetRemoved={item.targetRemoved}
            />
          </article>
        ))
      )}
    </div>
  );
}

function filterTypeLabel(type: string): string {
  return type === "ALL" ? "" : ` about ${type.toLowerCase()}s`;
}
