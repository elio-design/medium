"use client";

import { useEffect } from "react";

/**
 * Scroll-reveal for cards/sections: elements slide up a few pixels as
 * they enter the viewport. Transform-only and never opacity-hidden, so
 * content is fully visible if JS or IntersectionObserver is unavailable,
 * and nothing is trapped invisible. Reduced-motion users get no
 * transform at all (CSS also neutralizes it as a backstop).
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
      { threshold: 0.08, rootMargin: "0px 0px -4% 0px" },
    );

    function watch(root: ParentNode) {
      root
        .querySelectorAll<HTMLElement>(REVEAL_SELECTOR)
        .forEach((el) => {
          if (!el.classList.contains("reveal")) {
            el.classList.add("reveal");
            observer.observe(el);
          }
        });
    }

    watch(document);

    // Route changes and async lists add new cards; watch for them.
    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement) {
            if (node.matches(REVEAL_SELECTOR)) watch(node.parentNode ?? document);
            else watch(node);
          }
        });
      }
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, []);

  return null;
}
