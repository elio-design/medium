import Link from "next/link";
import type { Metadata } from "next";
import MarkReadButton from "@/components/MarkReadButton";
import { getCurrentUser } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getDbNotifications } from "@/lib/db-content";
import { sampleNotifications } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Notifications" };

// Account-scoped: reads the signed-in user's rows when a DB is configured.
export const dynamic = "force-dynamic";

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter = "all" } = await searchParams;
  const dbConfigured = getDb() !== null;
  const user = dbConfigured ? await getCurrentUser() : null;
  const fromDb = user ? await getDbNotifications(user.id, filter === "unread") : null;

  const tabs = (
    <nav className="tabs" aria-label="Notification filter">
      <Link href="/notifications" className={filter === "all" ? "active" : ""}>
        All
      </Link>
      <Link
        href="/notifications?filter=unread"
        className={filter === "unread" ? "active" : ""}
      >
        Unread
      </Link>
    </nav>
  );

  if (dbConfigured && !fromDb) {
    return (
      <div className="page page-narrow">
        <h1>Notifications</h1>
        {tabs}
        <div className="empty-state">
          <h2>Sign in to see your notifications</h2>
          <p>Responses, followers, and story updates are private to your account.</p>
          <Link href="/signin" className="btn btn-green">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  if (!fromDb) {
    // No database configured: labeled sample fallback.
    const items = sampleNotifications.filter((n) => filter !== "unread" || n.unread);
    return (
      <div className="page page-narrow">
        <h1>Notifications</h1>
        <p className="page-lede">Sample account preview.</p>
        {tabs}
        {items.length === 0 ? (
          <div className="empty-state">
            <h2>You’re all caught up</h2>
            <p>New responses, followers, and stories will appear here.</p>
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className={`notification-row${item.unread ? " unread" : ""}`}>
              {item.unread ? (
                <span className="unread-dot" aria-label="Unread" />
              ) : (
                <span style={{ width: 8 }} />
              )}
              <div>
                {item.text}
                <small>{item.detail}</small>
              </div>
            </div>
          ))
        )}
      </div>
    );
  }

  return (
    <div className="page page-narrow">
      <h1>Notifications</h1>
      <p className="page-lede">
        {fromDb.unreadCount > 0
          ? `${fromDb.unreadCount} unread`
          : "You’re all caught up."}
      </p>
      {tabs}
      {fromDb.unreadCount > 0 ? (
        <p style={{ margin: "16px 0" }}>
          <MarkReadButton label="Mark all as read" />
        </p>
      ) : null}
      {fromDb.items.length === 0 ? (
        <div className="empty-state">
          <h2>You’re all caught up</h2>
          <p>New responses, followers, and stories will appear here.</p>
        </div>
      ) : (
        fromDb.items.map((item) => (
          <div key={item.id} className={`notification-row${item.unread ? " unread" : ""}`}>
            {item.unread ? (
              <span className="unread-dot" aria-label="Unread" />
            ) : (
              <span style={{ width: 8 }} />
            )}
            <div style={{ flex: 1 }}>
              {item.href ? <Link href={item.href}>{item.text}</Link> : item.text}
              <small>{item.detail}</small>
            </div>
            {item.unread ? <MarkReadButton ids={[item.id]} label="Mark read" /> : null}
          </div>
        ))
      )}
    </div>
  );
}
