"use client";

import { useState } from "react";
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

  async function clap() {
    if (myClaps >= 50) return;
    setClaps((c) => c + 1);
    setMyClaps((c) => c + 1);
    setNote(await postJson(`/api/posts/${postId}/clap`, { count: 1 }));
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
      <button type="button" onClick={clap} aria-label="Clap for this story">
        <ClapIcon size={21} filled={myClaps > 0} /> {formatCount(claps)}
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
