"use client";

import { useEffect } from "react";

/**
 * Toggles `.is-scrolled` on the sticky site header once the page
 * scrolls, so CSS can fade in a soft shadow (globals.css). rAF-throttled
 * passive listener; renders nothing.
 */
export default function HeaderScrollShadow() {
  useEffect(() => {
    const header = document.querySelector(".site-header");
    if (!header) return;
    let ticking = false;
    const update = () => {
      ticking = false;
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return null;
}
