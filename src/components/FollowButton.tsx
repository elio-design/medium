"use client";

import { useState } from "react";

export default function FollowButton({
  targetType,
  targetId,
  initialFollowing = false,
}: {
  targetType: "user" | "topic" | "publication";
  targetId: string;
  initialFollowing?: boolean;
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [note, setNote] = useState("");

  async function toggle() {
    const next = !following;
    setFollowing(next);
    setNote("");
    try {
      const res = await fetch("/api/follows", {
        method: next ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, targetId }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as
          | { error?: { message?: string } }
          | null;
        setFollowing(!next);
        setNote(data?.error?.message ?? "Sign in to follow for real.");
      }
    } catch {
      setFollowing(!next);
      setNote("Network error — change was not saved.");
    }
  }

  return (
    <span className="follow-wrap">
      <button
        type="button"
        className={following ? "btn btn-outline btn-sm" : "btn btn-green btn-sm"}
        onClick={toggle}
        aria-pressed={following}
      >
        {following ? "Following" : "Follow"}
      </button>
      {note ? <span className="inline-note" role="status">{note}</span> : null}
    </span>
  );
}
