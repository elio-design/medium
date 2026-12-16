/**
 * Loading skeletons shaped like the page they stand in for, so content
 * arriving does not shift layout (the old generic bars flashed at a
 * different width/height than the feed and settings column).
 * Per-route loading.tsx files use these so Link prefetch + click show
 * an instant layout-matched skeleton. Trade-off: a streamed shell means
 * a missing article/author/topic renders the 404 page with a 200 status.
 * No root loading.tsx, so other routes keep exact statuses.
 */
export default function PageSkeleton({
  variant = "page",
}: {
  variant?: "page" | "feed" | "settings" | "article" | "profile";
}) {
  if (variant === "feed") {
    return (
      <div className="feed-layout" role="status" aria-label="Loading">
        <div className="feed-main" aria-hidden="true">
          <div className="skeleton-tabs">
            <span className="skeleton-bar skeleton-tab" />
            <span className="skeleton-bar skeleton-tab" />
            <span className="skeleton-bar skeleton-tab" />
          </div>
          {[0, 1, 2, 3].map((i) => (
            <div className="skeleton-row" key={i}>
              <div className="skeleton-row-text">
                <div className="skeleton-bar skeleton-byline" />
                <div className="skeleton-bar skeleton-headline" />
                <div className="skeleton-bar skeleton-line" />
                <div className="skeleton-bar skeleton-meta" />
              </div>
              <div className="skeleton-bar skeleton-thumb" />
            </div>
          ))}
        </div>
        <aside className="right-rail" aria-hidden="true">
          <div className="skeleton-bar skeleton-rail-head" />
          <div className="skeleton-bar" />
          <div className="skeleton-bar skeleton-line-short" />
          <div className="skeleton-bar" />
        </aside>
        <span className="sr-only">Loading…</span>
      </div>
    );
  }
  if (variant === "settings") {
    return (
      <div className="page page-narrow" role="status" aria-label="Loading">
        <div aria-hidden="true">
          <div className="skeleton-bar skeleton-page-title" />
          <div className="skeleton-bar skeleton-line-short" />
          <div className="skeleton-bar skeleton-section-head" />
          <div className="skeleton-theme-grid">
            {[0, 1, 2, 3, 4].map((i) => (
              <div className="skeleton-bar skeleton-theme-card" key={i} />
            ))}
          </div>
          <div className="skeleton-bar skeleton-section-head" />
          <div className="skeleton-bar skeleton-field" />
          <div className="skeleton-bar skeleton-field" />
        </div>
        <span className="sr-only">Loading…</span>
      </div>
    );
  }
  if (variant === "article") {
    // Matches .article: 728px column, title, subtitle, author row,
    // hairline action bar, 16:9 cover, serif body lines.
    return (
      <div className="article" role="status" aria-label="Loading">
        <div aria-hidden="true">
          <div className="skeleton-bar skeleton-article-title" />
          <div className="skeleton-bar skeleton-article-title skeleton-line-short" />
          <div className="skeleton-bar skeleton-byline" />
          <div className="skeleton-actionbar" />
          <div className="skeleton-bar skeleton-cover" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div className="skeleton-bar skeleton-body-line" key={i} />
          ))}
        </div>
        <span className="sr-only">Loading…</span>
      </div>
    );
  }
  if (variant === "profile") {
    // Matches author/topic/publication .page: heading, lede, rows.
    return (
      <div className="page" role="status" aria-label="Loading">
        <div aria-hidden="true">
          <div className="skeleton-bar skeleton-page-title" />
          <div className="skeleton-bar skeleton-line-short" />
          {[0, 1, 2].map((i) => (
            <div className="skeleton-row" key={i}>
              <div className="skeleton-row-text">
                <div className="skeleton-bar skeleton-byline" />
                <div className="skeleton-bar skeleton-headline" />
                <div className="skeleton-bar skeleton-meta" />
              </div>
              <div className="skeleton-bar skeleton-thumb" />
            </div>
          ))}
        </div>
        <span className="sr-only">Loading…</span>
      </div>
    );
  }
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
