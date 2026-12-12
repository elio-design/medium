/**
 * Loading skeleton for account/feed segments. Deliberately NOT a root
 * loading.tsx: a root boundary streams a 200 shell before dynamic
 * article/author/topic pages can return a real 404.
 */
export default function PageSkeleton() {
  return (
    <div className="skeleton" role="status" aria-label="Loading">
      <div className="skeleton-bar skeleton-title" aria-hidden="true" />
      <div className="skeleton-bar skeleton-line" aria-hidden="true" />
      <div className="skeleton-bar skeleton-line" aria-hidden="true" />
      <div className="skeleton-bar skeleton-line-short" aria-hidden="true" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
