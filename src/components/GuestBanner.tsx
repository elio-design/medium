import Link from "next/link";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { isGuestEmail } from "@/lib/guest";

/** Subtle strip shown while browsing as a guest. */
export default async function GuestBanner() {
  let guest = false;
  if (getDb()) {
    const user = await getCurrentUser();
    guest = isGuestEmail(user?.email);
  } else {
    guest = (await cookies()).has("inkwell-guest-preview");
  }
  if (!guest) return null;
  return (
    <div className="guest-banner" role="status">
      <span>
        Browsing as guest — everything is open.{" "}
        <Link href="/signin">Sign in</Link> later to keep your stories
        across devices.
      </span>
    </div>
  );
}
