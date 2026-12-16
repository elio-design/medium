/**
 * Self-contained editorial cover artwork.
 *
 * Medium's vibe comes from photography providing the color while the UI
 * stays near-monochrome (docs/MEDIUM_UX_REFERENCE.md §2.1/§6). Inkwell has
 * no image hosting yet, and hotlinking stock CDNs would be unreliable and
 * licensing-fragile, so covers are generated SVG scenes: layered
 * landscape/architectural compositions with atmospheric gradients and film
 * grain, seeded deterministically per story slug. Same slug = same cover,
 * on every surface, with zero network cost. When real uploads land, this
 * component is the single swap point.
 */

const SCENES = [
  { sky: ["#f6d8a8", "#e8906f", "#b3541e"], far: "#8a5a44", mid: "#5d3a2e", near: "#2e1d18", sun: "#fff3d6" },
  { sky: ["#cfe4f2", "#8fb6d9", "#4a7298"], far: "#5d7f9e", mid: "#38536e", near: "#1d2f42", sun: "#ffffff" },
  { sky: ["#e8ddf5", "#b79ce0", "#6b4fa1"], far: "#7a639e", mid: "#4c3868", near: "#241838", sun: "#f5efff" },
  { sky: ["#d9ecd2", "#8fbf7f", "#3f7a4e"], far: "#5d8a5a", mid: "#35573a", near: "#16281a", sun: "#fffbe8" },
  { sky: ["#fde3d3", "#f2a97e", "#c25e3a"], far: "#9e6a4a", mid: "#663f28", near: "#301c10", sun: "#fff6e0" },
  { sky: ["#cff0ee", "#6fc3bd", "#1f6f6a"], far: "#4a8a86", mid: "#2a5754", near: "#102826", sun: "#ffffff" },
  { sky: ["#fbe8ec", "#efa8b8", "#b84a6e"], far: "#9e5d72", mid: "#66384a", near: "#2e1620", sun: "#fff0f4" },
  { sky: ["#fef3c7", "#f5c86e", "#b47a1e"], far: "#9e7f44", mid: "#66502a", near: "#2e2410", sun: "#fffdf0" },
  { sky: ["#dbe7f3", "#93aed0", "#46648c"], far: "#5d789c", mid: "#384e6b", near: "#182636", sun: "#ffffff" },
  { sky: ["#e0f2e4", "#86c79a", "#2f7a4d"], far: "#57916b", mid: "#33573f", near: "#14261a", sun: "#f4fff0" },
  { sky: ["#ede9fe", "#b8a6e8", "#5e4a9e"], far: "#7a68b0", mid: "#4a3d70", near: "#1e1836", sun: "#f6f0ff" },
  { sky: ["#ffedd5", "#fdba74", "#c25e1e"], far: "#9e6f44", mid: "#664628", near: "#2e1e10", sun: "#fff8e8" },
  { sky: ["#e8f0f8", "#a8c4de", "#5d84a8"], far: "#6e8fae", mid: "#425c78", near: "#1c2c3e", sun: "#ffffff" },
  { sky: ["#f3e8d8", "#d8b88a", "#8a6434"], far: "#9e7f56", mid: "#665034", near: "#2e2414", sun: "#fffaf0" },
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
  large = false,
}: {
  seed: string;
  title?: string;
  large?: boolean;
}) {
  const h = hash(seed);
  const scene = SCENES[h % SCENES.length];
  const variant = Math.floor(h / 7) % 4;
  const sunX = 60 + (h % 200);
  const sunY = 44 + (Math.floor(h / 13) % 40);
  const sunR = 22 + (Math.floor(h / 29) % 18);
  const id = `cov-${h.toString(36)}${large ? "-lg" : ""}`;

  return (
    <svg
      className="cover-art"
      viewBox="0 0 320 214"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={title ? `Cover artwork for ${title}` : "Cover artwork"}
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={scene.sky[0]} />
          <stop offset="55%" stopColor={scene.sky[1]} />
          <stop offset="100%" stopColor={scene.sky[2]} />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={scene.sun} stopOpacity=".85" />
          <stop offset="100%" stopColor={scene.sun} stopOpacity="0" />
        </radialGradient>
        {large ? (
          <filter id={`${id}-grain`}>
            <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="linear" slope=".07" />
            </feComponentTransfer>
          </filter>
        ) : null}
      </defs>

      <rect width="320" height="214" fill={`url(#${id}-sky)`} />
      <circle cx={sunX} cy={sunY} r={sunR * 2.6} fill={`url(#${id}-glow)`} />
      <circle cx={sunX} cy={sunY} r={sunR} fill={scene.sun} opacity=".92" />

      {variant === 0 && (
        <>
          {/* Layered ridges */}
          <path d="M0 128 L70 92 L140 118 L210 84 L320 122 L320 214 L0 214 Z" fill={scene.far} opacity=".75" />
          <path d="M0 156 L90 118 L175 148 L250 116 L320 150 L320 214 L0 214 Z" fill={scene.mid} opacity=".9" />
          <path d="M0 188 L110 152 L205 182 L320 158 L320 214 L0 214 Z" fill={scene.near} />
        </>
      )}
      {variant === 1 && (
        <>
          {/* Arches / architecture */}
          <path d="M0 214 L0 150 L320 150 L320 214 Z" fill={scene.mid} opacity=".55" />
          <path d="M36 214 L36 96 A44 44 0 0 1 124 96 L124 214 Z" fill={scene.far} opacity=".85" />
          <path d="M116 214 L116 72 A52 52 0 0 1 220 72 L220 214 Z" fill={scene.mid} opacity=".92" />
          <path d="M212 214 L212 110 A38 38 0 0 1 288 110 L288 214 Z" fill={scene.near} />
          <rect x="0" y="196" width="320" height="18" fill={scene.near} opacity=".85" />
        </>
      )}
      {variant === 2 && (
        <>
          {/* Waves / water */}
          <path d="M0 118 Q80 100 160 118 T320 118 L320 214 L0 214 Z" fill={scene.far} opacity=".7" />
          <path d="M0 146 Q80 128 160 146 T320 146 L320 214 L0 214 Z" fill={scene.mid} opacity=".88" />
          <path d="M0 176 Q80 160 160 176 T320 176 L320 214 L0 214 Z" fill={scene.near} />
          <path d={`M${sunX - 26} 132 h52 M${sunX - 18} 158 h36 M${sunX - 10} 184 h20`} stroke={scene.sun} strokeWidth="3" strokeLinecap="round" opacity=".55" />
        </>
      )}
      {variant === 3 && (
        <>
          {/* Concentric editorial arcs */}
          <circle cx="252" cy="196" r="150" fill="none" stroke={scene.far} strokeWidth="26" opacity=".65" />
          <circle cx="252" cy="196" r="104" fill="none" stroke={scene.mid} strokeWidth="24" opacity=".85" />
          <circle cx="252" cy="196" r="60" fill={scene.near} opacity=".95" />
          <path d="M0 214 L0 178 L150 178 L190 214 Z" fill={scene.near} opacity=".8" />
        </>
      )}

      {large ? <rect width="320" height="214" filter={`url(#${id}-grain)`} /> : null}
      <rect width="320" height="214" fill="none" stroke="rgba(0,0,0,.08)" />
    </svg>
  );
}
