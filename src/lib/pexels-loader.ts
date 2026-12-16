/**
 * next/image custom loader: covers are served straight from the
 * Pexels CDN (free license, free CDN — boss direction 2026-12-16),
 * which resizes/compresses per width. This avoids Vercel image
 * optimization quota and an extra optimizer hop; the browser talks
 * directly to images.pexels.com (preconnected in the root layout).
 */
export default function pexelsLoader({
  src,
  width,
  quality,
}: {
  src: string;
  width: number;
  quality?: number;
}): string {
  if (!src.includes("images.pexels.com")) return src;
  const params = new URLSearchParams({
    auto: "compress",
    cs: "tinysrgb",
    w: String(width),
    q: String(quality ?? 75),
  });
  return `${src}?${params.toString()}`;
}
