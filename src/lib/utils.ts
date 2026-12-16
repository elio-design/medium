export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80)
    .replace(/^-|-$/g, "");
}

export function readingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** First two paragraphs — the public preview of a member-only story. */
export function previewText(text: string): string {
  return text.split(/\n\s*\n/).slice(0, 2).join("\n\n");
}

/**
 * Excerpt safe to show in lists/search. For member-only stories it is
 * derived from the preview paragraphs only, so paid content past the
 * paywall can never leak through card/search excerpts.
 */
export function excerptForPost(text: string, memberOnly: boolean): string {
  return excerpt(memberOnly ? previewText(text) : text);
}

export function excerpt(text: string, max = 180): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

export function formatCount(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0)}K`;
  return `${(n / 1_000_000).toFixed(1)}M`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function priceLabel(cents?: number | null): string {
  if (!cents) return "Free";
  return `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
}
