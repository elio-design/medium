"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

/**
 * Top progress bar for client navigations. Server pages can take a
 * second or more (database round-trips), and without feedback a click
 * feels dead. The bar starts on internal-link pointerdown (before click/navigation), eases toward
 * ~85% while waiting, and completes when the route changes.
 * Transform-only (compositor), respects prefers-reduced-motion via CSS.
 */
function ProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Route changed: finish and fade out.
  useEffect(() => {
    setState((current) => (current === "loading" ? "done" : current));
    timer.current = setTimeout(() => setState("idle"), 350);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [pathname, searchParams]);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const anchor = (event.target as HTMLElement).closest?.("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      const target = anchor.getAttribute("target");
      if (target && target !== "_self") return;
      const url = new URL(href, window.location.href);
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      ) {
        return; // Same page (e.g. anchor) — no navigation to wait for.
      }
      setState("loading");
    }
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, []);

  if (state === "idle") return null;
  return (
    <div
      className={`nav-progress${state === "done" ? " nav-progress-done" : ""}`}
      role="progressbar"
      aria-label="Loading page"
      aria-busy={state === "loading"}
    >
      <div className="nav-progress-bar" />
    </div>
  );
}

export default function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <ProgressBar />
    </Suspense>
  );
}
