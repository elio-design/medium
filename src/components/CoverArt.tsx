/**
 * Clean, flat cover artwork.
 *
 * Boss direction (2026-12-16): clean and simple. Covers are quiet
 * neutral compositions — flat grays, no gradients, no glow, no grain —
 * seeded deterministically per story slug so the same story always
 * shows the same cover, with zero network cost. When real photo
 * uploads land, this component is the single swap point.
 */

const TONES = [
  { bg: "#f4f4f4", far: "#dcdcdc", mid: "#b5b5b5", near: "#2b2b2b" },
  { bg: "#f2f2f2", far: "#d8d8d8", mid: "#a9a9a9", near: "#1f1f1f" },
  { bg: "#f5f5f3", far: "#dededb", mid: "#bdbdb8", near: "#333330" },
  { bg: "#f1f3f1", far: "#d6ddd6", mid: "#aebbae", near: "#26302a" },
] as const;

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export default function CoverArt({
  seed,
  title,
}: {
  seed: string;
  title?: string;
  large?: boolean;
}) {
  const h = hash(seed);
  const tone = TONES[h % TONES.length];
  const variant = Math.floor(h / 7) % 4;
  const cx = 70 + (h % 180);
  const cy = 52 + (Math.floor(h / 13) % 36);
  const r = 20 + (Math.floor(h / 29) % 14);

  return (
    <svg
      className="cover-art"
      viewBox="0 0 320 214"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={title ? `Cover artwork for ${title}` : "Cover artwork"}
      focusable="false"
    >
      <rect width="320" height="214" fill={tone.bg} />
      <circle cx={cx} cy={cy} r={r} fill={tone.mid} />
      {variant === 0 && (
        <>
          <path d="M0 140 L80 104 L160 132 L240 100 L320 134 L320 214 L0 214 Z" fill={tone.far} />
          <path d="M0 176 L110 142 L210 170 L320 148 L320 214 L0 214 Z" fill={tone.near} />
        </>
      )}
      {variant === 1 && (
        <>
          <path d="M40 214 L40 108 A42 42 0 0 1 124 108 L124 214 Z" fill={tone.far} />
          <path d="M124 214 L124 84 A48 48 0 0 1 220 84 L220 214 Z" fill={tone.mid} />
          <path d="M220 214 L220 122 A36 36 0 0 1 292 122 L292 214 Z" fill={tone.near} />
        </>
      )}
      {variant === 2 && (
        <>
          <path d="M0 126 Q80 110 160 126 T320 126 L320 214 L0 214 Z" fill={tone.far} />
          <path d="M0 158 Q80 142 160 158 T320 158 L320 214 L0 214 Z" fill={tone.mid} />
          <path d="M0 188 Q80 174 160 188 T320 188 L320 214 L0 214 Z" fill={tone.near} />
        </>
      )}
      {variant === 3 && (
        <>
          <circle cx="252" cy="198" r="138" fill="none" stroke={tone.far} strokeWidth="24" />
          <circle cx="252" cy="198" r="94" fill="none" stroke={tone.mid} strokeWidth="22" />
          <circle cx="252" cy="198" r="52" fill={tone.near} />
        </>
      )}
    </svg>
  );
}
