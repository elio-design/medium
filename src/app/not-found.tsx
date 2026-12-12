import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="page">
      <div className="empty-state">
        <h1>Page not found</h1>
        <p>The story or page you are looking for does not exist.</p>
        <p>
          <Link href="/home" className="btn btn-green">
            Go to your feed
          </Link>{" "}
          <Link href="/search" className="btn btn-outline">
            Search Inkwell
          </Link>
        </p>
      </div>
    </div>
  );
}
