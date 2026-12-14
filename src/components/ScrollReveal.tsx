"use client";

import { useEffect } from "react";

/**
 * Scroll-reveal for cards/sections: elements slide up a few pixels as
 * they enter the viewport. Transform-only and never opacity-hidden, so
 * content is fully visible if JS or IntersectionObserver is unavailable.
 *
 * Smoothness rules:
 * - Elements already in (or above) the viewport are marked revealed
 *   instantly with no transition, so first paint never shifts.
 * - Only below-the-fold elements animate, once, then unobserve.
 * - Mutation batches are coalesced into one animation frame and
 *   drawer/overlay subtrees are ignored, so DOM churn elsewhere
 *   (menus, drawer, toasts) never triggers selector scans mid-scroll.
 */
const REVEAL_SELECTOR =
  ".story-card, .report-card, .landing-section, .list-row, " +
  ".notification-row, .theme-option, .rail-author, .response";

export default function ScrollReveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    if (!("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.05, rootMargin: "0px 0px -2% 0px" },
    );

    function watch(root: ParentNode) {
      const viewportBottom = window.innerHeight;
      root.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((el) => {
        if (el.classList.contains("reveal")) return;
        el.classList.add("reveal");
        if (el.getBoundingClientRect().top < viewportBottom) {
          // Already visible: no animation, no layout shift on load.
          el.classList.add("reveal-instant", "is-revealed");
        } else {
          observer.observe(el);
        }
      });
    }

    watch(document);

    let frame = 0;
    const pendingRoots = new Set<ParentNode>();
    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;
          if (node.closest(".notif-overlay, .account-dropdown")) return;
          pendingRoots.add(
            node.matches(REVEAL_SELECTOR) ? (node.parentNode ?? document) : node,
          );
        });
      }
      if (pendingRoots.size === 0 || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        pendingRoots.forEach((root) => watch(root));
        pendingRoots.clear();
      });
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      mutations.disconnect();
    };
  }, []);

  return null;
}
