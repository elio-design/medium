import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getDbNotifications } from "@/lib/db-content";
import { sampleNotifications } from "@/lib/sample-data";

export const dynamic = "force-dynamic";

/**
 * Notification list for the desktop drawer. Mirrors the /notifications
 * page states: real rows for a signed-in user, labeled sample items
 * when no database is configured, and an explicit signed-out state
 * (never another user's data) when a DB exists without a session.
 */
export async function GET() {
  if (!getDb()) {
    return NextResponse.json(
      {
        mode: "sample",
        unreadCount: sampleNotifications.filter((n) => n.unread).length,
        items: sampleNotifications.map((n) => ({ ...n, href: null })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { mode: "signed-out", unreadCount: 0, items: [] },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const data = await getDbNotifications(user.id, false);
  if (!data) {
    // Database configured but unreachable: fail loud rather than
    // presenting sample data as the user's own notifications.
    return NextResponse.json(
      { error: { message: "Notifications are temporarily unavailable." } },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { mode: "account", unreadCount: data.unreadCount, items: data.items },
    { headers: { "Cache-Control": "no-store" } },
  );
}
