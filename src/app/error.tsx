"use client";

import Link from "next/link";

/**
 * Route-level error boundary. Keeps the header/footer shell, explains
 * plainly, and offers retry + a way back to the feed. Error details are
 * never rendered to the reader.
 */
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="page">
      <div className="error-state" role="alert">
        <h1>Something went wrong</h1>
        <p>
          This page could not be loaded. It may be a temporary problem —
          try again, or head back to your feed.
        </p>
        <p>
          <button type="button" className="btn btn-green" onClick={reset}>
            Try again
          </button>{" "}
          <Link href="/home" className="btn btn-outline">
            Go to your feed
          </Link>
        </p>
      </div>
    </div>
  );
}
