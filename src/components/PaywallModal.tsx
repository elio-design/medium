"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import SubscribePanel from "./SubscribePanel";

export default function PaywallModal({ authorName, authorUsername, publicationName, publicationSlug }: {
  authorName: string; authorUsername: string; publicationName?: string; publicationSlug?: string;
}) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open ]);
  return (
    <div className="paywall">
      <h2>Read the rest of this story</h2>
      <p>You’ve read the synopsis. Subscribe to {publicationName ?? authorName} to read the full story — checkout is a preview right now, so nothing is charged.</p>
      <div className="hero-actions">
        <button type="button" className="btn btn-green" onClick={() => setOpen(true)}>Subscribe to read</button>
        <Link href="/signin" className="btn btn-outline">Continue as guest or sign in</Link>
      </div>
      {open ? (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="modal-card" role="dialog" aria-modal="true" aria-label="Subscribe to read the full story" onClick={(e) => e.stopPropagation()}>
            <button ref={closeRef} type="button" className="modal-close" aria-label="Close" onClick={() => setOpen(false)}>×</button>
            <SubscribePanel
              targetType={publicationSlug ? "publication" : "writer"}
              targetId={publicationSlug ?? authorUsername}
              name={publicationName ?? authorName}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
