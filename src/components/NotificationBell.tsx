"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";

type NotificationItem = {
  id: string;
  text: string;
  detail: string;
  unread: boolean;
  href: string | null;
};

type DrawerData = {
  mode: "account" | "sample" | "signed-out";
  unreadCount: number;
  items: NotificationItem[];
};

const DESKTOP_QUERY = "(min-width: 1024px)";

/**
 * Notification bell. On desktop (>=1024px) it opens a right-side
 * drawer overlay instead of navigating; on smaller screens (and for
 * modified clicks) it behaves as a plain link to /notifications.
 */
export default function NotificationBell({ unread }: { unread: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<DrawerData | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const bellRef = useRef<HTMLAnchorElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    bellRef.current?.focus();
  }, []);

  async function load() {
    setError("");
    try {
      const res = await fetch("/api/notifications", {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("load failed");
      setData((await res.json()) as DrawerData);
    } catch {
      setError("Could not load notifications. Open the full page instead.");
    }
  }

  function onBellClick(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0 ||
      !window.matchMedia(DESKTOP_QUERY).matches
    ) {
      return; // Mobile / modified click: navigate to /notifications.
    }
    event.preventDefault();
    setOpen(true);
    void load();
  }

  // Focus the drawer on open, lock body scroll, close on Escape.
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  // Keep Tab inside the drawer while it is open.
  function onDrawerKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab" || !drawerRef.current) return;
    const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled])',
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  async function markRead(ids?: string[]) {
    if (!data) return;
    if (data.mode === "sample") {
      // Sample preview has no account rows to update; reflect locally.
      setData({
        ...data,
        items: data.items.map((item) =>
          !ids || ids.includes(item.id) ? { ...item, unread: false } : item,
        ),
        unreadCount: ids
          ? data.items.filter((i) => i.unread && !ids.includes(i.id)).length
          : 0,
      });
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ids ? { ids } : { all: true }),
      });
      if (!res.ok) throw new Error("update failed");
      setData({
        ...data,
        items: data.items.map((item) =>
          !ids || ids.includes(item.id) ? { ...item, unread: false } : item,
        ),
        unreadCount: ids
          ? data.items.filter((i) => i.unread && !ids.includes(i.id)).length
          : 0,
      });
      router.refresh(); // Update the header badge.
    } catch {
      setError("Could not update notifications. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Link
        ref={bellRef}
        href="/notifications"
        onClick={onBellClick}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="nav-icon"
      >
        <svg
          className="nav-bell"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 ? (
          <span className="badge" aria-hidden="true">
            {unread}
          </span>
        ) : null}
      </Link>

      {open ? (
        <div className="notif-overlay">
          <button
            type="button"
            className="notif-backdrop"
            aria-label="Close notifications"
            onClick={close}
            tabIndex={-1}
          />
          <div
            ref={drawerRef}
            className="notif-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="notif-drawer-title"
            onKeyDown={onDrawerKeyDown}
          >
            <div className="notif-drawer-head">
              <h2 id="notif-drawer-title">Notifications</h2>
              <button
                ref={closeRef}
                type="button"
                className="notif-close"
                onClick={close}
                aria-label="Close notifications"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {error ? (
              <p className="notif-drawer-note" role="status">
                {error}
              </p>
            ) : null}

            {!data && !error ? (
              <div aria-busy="true" aria-label="Loading notifications">
                {[0, 1, 2].map((i) => (
                  <div className="notif-skeleton-row" key={i} aria-hidden="true">
                    <span className="skeleton-bar notif-skeleton-dot" />
                    <span className="notif-skeleton-text">
                      <span className="skeleton-bar" />
                      <span className="skeleton-bar skeleton-line-short" />
                    </span>
                  </div>
                ))}
              </div>
            ) : data?.mode === "signed-out" ? (
              <div className="empty-state notif-drawer-empty">
                <h3>Sign in to see your notifications</h3>
                <p>Responses, followers, and story updates are private to your account.</p>
                <Link href="/signin" className="btn btn-green" onClick={close}>
                  Sign in
                </Link>
              </div>
            ) : data ? (
              <>
                {data.mode === "sample" ? (
                  <p className="notif-drawer-note">Sample account preview.</p>
                ) : null}
                {data.unreadCount > 0 ? (
                  <p className="notif-drawer-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => void markRead()}
                      disabled={busy}
                    >
                      Mark all as read
                    </button>
                  </p>
                ) : null}
                <div className="notif-drawer-list">
                  {data.items.length === 0 ? (
                    <div className="notif-empty">
                      <span className="notif-empty-icon" aria-hidden="true">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                        </svg>
                      </span>
                      <h3>You’re all caught up</h3>
                      <p>
                        When someone responds to your stories, follows you, or
                        publishes in a topic you follow, it will land here.
                      </p>
                      <div className="notif-empty-actions">
                        <Link href="/home" className="btn btn-green btn-sm" onClick={close}>
                          Explore stories
                        </Link>
                        <Link href="/write" className="btn btn-outline btn-sm" onClick={close}>
                          Write a story
                        </Link>
                      </div>
                      <p className="notif-empty-hint">
                        Tip: follow writers and topics to fill this inbox with
                        stories worth your time.
                      </p>
                    </div>
                  ) : (
                    data.items.map((item) => (
                      <div
                        key={item.id}
                        className={`notification-row${item.unread ? " unread" : ""}`}
                      >
                        {item.unread ? (
                          <span className="unread-dot" aria-label="Unread" />
                        ) : (
                          <span className="unread-spacer" aria-hidden="true" />
                        )}
                        <div className="notif-drawer-text">
                          {item.href ? (
                            <Link href={item.href} onClick={close}>
                              {item.text}
                            </Link>
                          ) : (
                            item.text
                          )}
                          <small>{item.detail}</small>
                        </div>
                        {item.unread ? (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => void markRead([item.id])}
                            disabled={busy}
                          >
                            Mark read
                          </button>
                        ) : null}
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : null}

            <div className="notif-drawer-foot">
              <Link href="/notifications" onClick={close}>
                See all notifications
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
