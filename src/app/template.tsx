"use client";

import { usePathname } from "next/navigation";

/**
 * Route template: remounts on every navigation. Keying the wrapper on
 * the pathname guarantees the page-enter animation (globals.css
 * `.page-transition`, 320ms fade-rise) replays per route change —
 * including same-template navigations where React would otherwise
 * reuse the node. Header/footer live in the root layout and stay put.
 * Scroll resets instantly on navigation — see `data-scroll-behavior`
 * in layout.tsx. Disabled under prefers-reduced-motion in CSS.
 */
export default function Template({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="page-transition">
      {children}
    </div>
  );
}
