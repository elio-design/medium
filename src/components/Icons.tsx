/**
 * Inkwell line-icon set. Hand-drawn stroke icons (24px grid, currentColor)
 * so every theme recolors them through text color. Decorative by default:
 * callers provide aria-labels on the interactive element.
 */
type IconProps = { size?: number; filled?: boolean; className?: string };

function base({ size = 20, className }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
    focusable: false,
  };
}

export function SearchIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </svg>
  );
}

export function WriteIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

export function BellIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
      <path d="M13.7 20a2 2 0 0 1-3.4 0" />
    </svg>
  );
}

export function ClapIcon({ filled, ...props }: IconProps) {
  return (
    <svg {...base(props)} fill={filled ? "currentColor" : "none"}>
      <path d="M7.5 11.5 5 9a1.8 1.8 0 0 1 2.6-2.5l1.9 1.9V4.6a1.7 1.7 0 0 1 3.4 0v4.2l.4.1V3.6a1.7 1.7 0 0 1 3.4 0v5.6l.4.1V5.1a1.7 1.7 0 0 1 3.4 0v7.4c0 4.2-3 7.5-7.2 7.5-2.8 0-4.6-1.1-6.2-3.4L4.6 13a1.9 1.9 0 0 1 2.9-1.5Z" />
    </svg>
  );
}

export function CommentIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-3-.4-4.2-1.1L3 20l1.1-5.3A8.5 8.5 0 1 1 21 11.5Z" />
    </svg>
  );
}

export function BookmarkIcon({ filled, ...props }: IconProps) {
  return (
    <svg {...base(props)} fill={filled ? "currentColor" : "none"}>
      <path d="M6 3.5h12V21l-6-4.2L6 21Z" />
    </svg>
  );
}

export function ShareIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 15V4" />
      <path d="m7.5 8 4.5-4.5L16.5 8" />
      <path d="M5 13v6.5A1.5 1.5 0 0 0 6.5 21h11A1.5 1.5 0 0 0 19 19.5V13" />
    </svg>
  );
}

export function MoreIcon(props: IconProps) {
  return (
    <svg {...base(props)} fill="currentColor" stroke="none">
      <circle cx="5" cy="12" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="19" cy="12" r="1.8" />
    </svg>
  );
}

export function StarIcon(props: IconProps) {
  return (
    <svg {...base(props)} fill="currentColor" stroke="none">
      <path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.7l-5.4 2.9 1.1-6L3.2 9.4l6.1-.8Z" />
    </svg>
  );
}

export function HomeIcon({ filled, ...props }: IconProps) {
  return (
    <svg {...base(props)} fill={filled ? "currentColor" : "none"}>
      <path d="m3.5 10.5 8.5-7 8.5 7" />
      <path d="M5.5 9.5V21h13V9.5" />
      <path d="M9.5 21v-6h5v6" />
    </svg>
  );
}

export function LibraryIcon({ filled, ...props }: IconProps) {
  return (
    <svg {...base(props)} fill={filled ? "currentColor" : "none"}>
      <path d="M5 3.5h3.5v17H5z" />
      <path d="M10.5 3.5H14v17h-3.5z" />
      <path d="m16.2 4.6 3.3-.9 4 16.4-3.3.9z" />
    </svg>
  );
}

export function ProfileIcon({ filled, ...props }: IconProps) {
  return (
    <svg {...base(props)} fill={filled ? "currentColor" : "none"}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c1.4-3.4 4.2-5 7.5-5s6.1 1.6 7.5 5" />
    </svg>
  );
}

export function TrendingIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m3.5 17 6-6 4 4 7-7.5" />
      <path d="M14.5 7.5h6v6" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}
