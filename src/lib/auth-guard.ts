import { cache } from "react";
import { auth } from "./auth";
import { getDb } from "./db";

export type CurrentUser = {
  id: string;
  name?: string | null;
  username?: string | null;
  email?: string | null;
  image?: string | null;
  /** Role from the database row, never from a client/session claim. */
  role: "USER" | "EDITOR" | "ADMIN";
};

/**
 * Returns the signed-in user or null. API routes must treat null as 401.
 * There is deliberately no development auth bypass.
 *
 * When a database is configured the user row is re-read on every request:
 * role changes and suspensions (soft-delete via `deletedAt`, set by the
 * moderation UI) take effect immediately, even with a live session.
 *
 * Wrapped in React `cache()` so the layout, header, guest banner, right
 * rail, and page share one session + user lookup per request instead of
 * repeating the same two database round-trips up to five times. The memo
 * is request-scoped only — nothing is cached across requests.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  try {
    const session = await auth();
    if (!session?.user?.id) return null;
    const db = getDb();
    if (!db) {
      return {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
        role: "USER",
      };
    }
    const row = await db.user.findFirst({
      where: { id: session.user.id, deletedAt: null },
      select: { id: true, name: true, username: true, email: true, image: true, role: true },
    });
    if (!row) return null;
    return row;
  } catch {
    // Auth not configured yet (no secret/providers): fail closed.
    return null;
  }
});
