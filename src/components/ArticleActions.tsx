"use client";

import { useEffect, useRef, useState } from "react";
import { formatCount } from "@/lib/utils";
import { BookmarkIcon, ClapIcon, CommentIcon, MoreIcon, ShareIcon } from "./Icons";

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.ok) return "";
  const data = (await res.json().catch(() => null)) as
    | { error?: { message?: string } }
    | null;
  return data?.error?.message ?? "Sign in to save this for real.";
}

export default function ArticleActions({
  postId,
  initialClaps,
  commentCount,
}: {
  postId: string;
  initialClaps: number;
  commentCount: number;
}) {
  const [claps, setClaps] = useState(initialClaps);
  const [myClaps, setMyClaps] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);
  const [note, setNote] = useState("");

  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingClaps = useRef(0);
  const [burst, setBurst] = useState(0);

  function stopHold() {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    if (pendingClaps.current > 0) {
      const count = pendingClaps.current;
      pendingClaps.current = 0;
      void postJson(`/api/posts/${postId}/clap`, { count }).then(setNote);
    }
  }

  useEffect(
    () => () => {
      if (holdTimer.current) clearTimeout(holdTimer.current);
    },
    [],
  );

  function clapOnce() {
    setMyClaps((mine) => {
      if (mine >= 50) return mine;
      pendingClaps.current += 1;
      setClaps((c) => c + 1);
      setBurst((b) => b + 1);
      return mine + 1;
    });
  }

  function startHold() {
    clapOnce();
    stopHoldTimerOnly();
    // Press-and-hold accelerates, Medium-style; one batched POST on release.
    let delay = 320;
    const tick = () => {
      clapOnce();
      delay = Math.max(70, delay * 0.82);
      holdTimer.current = setTimeout(tick, delay);
    };
    holdTimer.current = setTimeout(tick, 380);
  }

  function stopHoldTimerOnly() {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
  }

  async function bookmark() {
    setBookmarked((b) => !b);
    setNote(await postJson(`/api/posts/${postId}/bookmark`, {}));
  }

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ url }).catch(() => undefined);
    } else {
      await navigator.clipboard.writeText(url).catch(() => undefined);
      setNote("Link copied.");
    }
  }

  async function report() {
    const reason = window.prompt("Report this story — reason:");
    if (!reason) return;
    setNote(
      await postJson("/api/reports", {
        targetType: "POST",
        targetId: postId,
        reason,
      }),
    );
  }

  return (
    <div className="action-bar">
      <button
        type="button"
        className="clap-button"
        onPointerDown={startHold}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); clapOnce(); stopHold(); } }}
        aria-label={`Clap for this story. You have clapped ${myClaps} times. Press and hold for more.`}
      >
        <span key={burst} className={burst ? "clap-burst" : undefined}>
          <ClapIcon size={21} filled={myClaps > 0} />
        </span>{" "}
        {formatCount(claps)}
      </button>
      <a href="#responses" aria-label="Jump to responses"className="action-link"><CommentIcon size={20} /> {commentCount}</a>
      <span className="action-spacer" />
      <button type="button" onClick={bookmark} aria-pressed={bookmarked} aria-label="Bookmark">
        <BookmarkIcon size={20} filled={bookmarked} />{bookmarked ? " Saved" : ""}
      </button>
      <button type="button" onClick={share} aria-label="Share"><ShareIcon size={19} /> Share</button>
      <button type="button" onClick={report} aria-label="Report"><MoreIcon size={20} /></button>
      {note ? <span className="inline-note" role="status">{note}</span> : null}
    </div>
  );
}
