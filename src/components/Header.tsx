import Link from "next/link";
import { getCurrentUser } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getDbHeaderState } from "@/lib/db-content";
import { initials } from "@/lib/utils";
import NotificationBell from "./NotificationBell";
import AccountMenu from "./AccountMenu";
import GuestButton, { ExitGuestButton } from "./GuestButton";
import { isGuestEmail } from "@/lib/guest";
import { SearchIcon, WriteIcon } from "./Icons";

// Server component: shows the signed-in user's real unread count and
// profile link when a database is configured; labeled sample preview
// otherwise, and an honest signed-out state with a DB but no session.
export default async function Header() {
  const dbConfigured = getDb() !== null;
  const user = dbConfigured ? await getCurrentUser() : null;
  // Username/name ride along on getCurrentUser; the header only needs
  // the unread count, so this is one small query instead of two.
  const unread = user ? await getDbHeaderState(user.id) : dbConfigured ? 0 : 2;
  const state = user ? { username: user.username, name: user.name } : null;
  const displayName = user?.name ?? null;
  const profileHref = user?.username ? `/author/${user.username}` : "/settings";
  const isGuest = isGuestEmail(user?.email);
  const avatarText = isGuest ? "G" : displayName ? initials(displayName) : dbConfigured ? "?" : "B";

  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="header-left">
          <Link href="/" className="wordmark" aria-label="Inkwell home">
            Inkwell
          </Link>
          <form action="/search" className="header-search" role="search">
            <SearchIcon size={19} />
            <input name="q" type="search" placeholder="Search" aria-label="Search Inkwell" />
          </form>
        </div>
        <nav className="header-nav" aria-label="Primary">
          <Link href="/legal/terms" className="nav-write nav-landing-only">Our story</Link>
          <Link href="/publications" className="nav-write nav-landing-only">Membership</Link>
          {user?.role === "ADMIN" ? (
            <Link href="/admin/moderation" className="nav-write">
              Moderation
            </Link>
          ) : null}
          <Link href="/write" className="nav-write">
            <WriteIcon size={19} /> Write
          </Link>
          <NotificationBell unread={unread} />
          {dbConfigured && !state ? (
            <>
              <Link href="/signin" className="nav-write">Sign in</Link>
              <Link href="/signin" className="btn btn-sm header-cta">Get started</Link>
            </>
          ) : null}
          <AccountMenu avatarText={avatarText}>
              <p className="account-note">
                {isGuest
                  ? "Guest"
                  : state
                    ? (displayName ?? "Signed in")
                  : dbConfigured
                    ? "Not signed in"
                    : "Sample account preview"}
              </p>
              {state ? <Link href={profileHref}>Profile</Link> : null}
              {!dbConfigured ? <Link href="/author/maya-chen">Profile</Link> : null}
              {user?.role === "ADMIN" ? (
                <>
                  <Link href="/admin/moderation">Moderation</Link>
                  <Link href="/admin/overview">Admin overview</Link>
                </>
              ) : null}
              <Link href="/publications">Publications</Link>
              <Link href="/library">Library</Link>
              <Link href="/home">Stories</Link>
              <Link href="/settings">Settings</Link>
              {isGuest ? <ExitGuestButton className="account-menu-btn" /> : null}
              {isGuest || !state ? <Link href="/signin">Sign in</Link> : null}
              {!state && dbConfigured ? (
                <span className="account-menu-guest">
                  <GuestButton className="account-menu-btn" />
                </span>
              ) : null}
          </AccountMenu>
        </nav>
      </div>
    </header>
  );
}
