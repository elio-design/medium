"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { Avatar } from "./StoryCard";
import { ClapIcon } from "./Icons";

type ResponseItem = {
  id: string;
  author: string;
  username: string;
  text: string;
  claps: number;
  createdAt: string;
  isReply?: boolean;
};

type ApiComment = {
  id: string;
  content?: string;
  text?: string;
  createdAt: string;
  author?: { name: string | null; username: string | null } | string;
  username?: string;
  claps?: number;
  _count?: { claps: number };
  replies?: ApiComment[];
};

function mapComment(comment: ApiComment, isReply = false): ResponseItem {
  const author =
    typeof comment.author === "string"
      ? comment.author
      : (comment.author?.name ?? comment.author?.username ?? "Unknown");
  const username =
    comment.username ??
    (typeof comment.author === "object" ? (comment.author?.username ?? "") : "");
  return {
    id: comment.id,
    author,
    username,
    text: comment.content ?? comment.text ?? "",
    claps: comment._count?.claps ?? comment.claps ?? 0,
    createdAt: comment.createdAt,
    isReply,
  };
}

export default function Responses({ postId }: { postId: string }) {
  const [items, setItems] = useState<ResponseItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(postId)}/comments`);
      if (!res.ok) return;
      const data = (await res.json()) as { comments?: ApiComment[] };
      const flat: ResponseItem[] = [];
      for (const comment of data.comments ?? []) {
        flat.push(mapComment(comment));
        for (const reply of comment.replies ?? []) flat.push(mapComment(reply, true));
      }
      setItems(flat);
    } catch {
      // Leave the list empty; the note area explains posting failures.
    } finally {
      setLoaded(true);
    }
  }, [postId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const content = draft.trim();
    if (!content) return;
    setNote("");
    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(postId)}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as
          | { error?: { message?: string } }
          | null;
        setNote(data?.error?.message ?? "Sign in to post responses for real.");
        return;
      }
      setDraft("");
      setNote("Response published.");
      await load();
    } catch {
      setNote("Network error — response was not published.");
    }
  }

  return (
    <section id="responses" className="responses">
      <h2>Responses ({items.length})</h2>
      <form onSubmit={submit} className="response-form">
        <label className="sr-only" htmlFor="response-input">
          Write a response
        </label>
        <textarea
          id="response-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="What are your thoughts?"
          rows={3}
          maxLength={5000}
        />
        <div className="response-form-actions">
          {note ? (
            <span className="inline-note" role="status">
              {note}
            </span>
          ) : (
            <span />
          )}
          <button type="submit" className="btn btn-green btn-sm" disabled={!draft.trim()}>
            Respond
          </button>
        </div>
      </form>
      {loaded && items.length === 0 ? (
        <p className="muted">No responses yet. Be the first to share your thoughts.</p>
      ) : null}
      {items.map((item) => (
        <article
          key={item.id}
          className="response"
          style={item.isReply ? { marginLeft: 32 } : undefined}
        >
          <p className="story-byline">
            <Avatar name={item.author} />
            {item.username ? (
              <Link href={`/author/${item.username}`}>{item.author}</Link>
            ) : (
              <span>{item.author}</span>
            )}
            <span className="muted">· {formatDate(item.createdAt)}</span>
          </p>
          <p>{item.text}</p>
          <p className="story-meta"><span className="meta-stat"><ClapIcon size={17} /> {item.claps}</span></p>
        </article>
      ))}
    </section>
  );
}
