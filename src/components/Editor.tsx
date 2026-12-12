"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "inkwell-draft-v1";

type Draft = {
  title: string;
  subtitle: string;
  body: string;
  topics: string[];
  memberOnly: boolean;
  license: string;
};

const emptyDraft: Draft = {
  title: "",
  subtitle: "",
  body: "",
  topics: [],
  memberOnly: false,
  license: "all-rights-reserved",
};

export default function Editor({ topics }: { topics: string[] }) {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [showPublish, setShowPublish] = useState(false);
  const [status, setStatus] = useState("Draft saved locally");
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) setDraft({ ...emptyDraft, ...(JSON.parse(saved) as Partial<Draft>) });
    } catch {
      // Corrupt local draft: start fresh.
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
        setStatus("Draft saved locally");
      } catch {
        setStatus("Could not save draft locally");
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [draft]);

  const words = useMemo(
    () => draft.body.trim().split(/\s+/).filter(Boolean).length,
    [draft.body],
  );

  function wrapSelection(before: string, after = before) {
    const el = bodyRef.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end, value } = el;
    const selected = value.slice(start, end) || "text";
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    setDraft((d) => ({ ...d, body: next }));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  function toggleTopic(topic: string) {
    setDraft((d) => ({
      ...d,
      topics: d.topics.includes(topic)
        ? d.topics.filter((t) => t !== topic)
        : d.topics.length >= 5
          ? d.topics
          : [...d.topics, topic],
    }));
  }

  async function submit(publish: boolean) {
    setStatus(publish ? "Publishing…" : "Saving draft to server…");
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draft.title,
          subtitle: draft.subtitle,
          contentText: draft.body,
          topics: draft.topics,
          tags: [],
          memberOnly: draft.memberOnly,
          license: draft.license,
          publish,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | { post?: { slug: string }; error?: { message?: string } }
        | null;
      if (res.ok && data?.post) {
        window.localStorage.removeItem(STORAGE_KEY);
        window.location.href = `/article/${data.post.slug}`;
        return;
      }
      setStatus(
        data?.error?.message ??
          "Could not reach the server. Your draft is still saved locally.",
      );
    } catch {
      setStatus("Network error. Your draft is still saved locally.");
    }
  }

  const canPublish = draft.title.trim().length > 0 && draft.body.trim().length > 0;

  return (
    <div className="editor">
      <div className="editor-topbar">
        <span className="muted" role="status">{status} · {words} words</span>
        <div>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => submit(false)} disabled={!canPublish}>
            Save draft
          </button>{" "}
          <button type="button" className="btn btn-green btn-sm" onClick={() => setShowPublish(true)} disabled={!canPublish}>
            Publish
          </button>
        </div>
      </div>

      <label className="sr-only" htmlFor="editor-title">Title</label>
      <input
        id="editor-title"
        className="editor-title"
        placeholder="Title"
        value={draft.title}
        maxLength={200}
        onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
      />
      <label className="sr-only" htmlFor="editor-subtitle">Subtitle</label>
      <input
        id="editor-subtitle"
        className="editor-subtitle"
        placeholder="Add a subtitle…"
        value={draft.subtitle}
        maxLength={300}
        onChange={(e) => setDraft((d) => ({ ...d, subtitle: e.target.value }))}
      />

      <div className="editor-toolbar" role="toolbar" aria-label="Formatting">
        <button type="button" onClick={() => wrapSelection("**")} aria-label="Bold"><strong>B</strong></button>
        <button type="button" onClick={() => wrapSelection("*")} aria-label="Italic"><em>i</em></button>
        <button type="button" onClick={() => wrapSelection("\n## ", "\n")} aria-label="Heading">H2</button>
        <button type="button" onClick={() => wrapSelection("\n> ", "\n")} aria-label="Quote">❝</button>
        <button type="button" onClick={() => wrapSelection("[", "](https://example.com)")} aria-label="Link">🔗</button>
      </div>

      <label className="sr-only" htmlFor="editor-body">Story</label>
      <textarea
        id="editor-body"
        ref={bodyRef}
        className="editor-body"
        placeholder="Tell your story…"
        value={draft.body}
        onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))}
        rows={18}
      />

      {showPublish ? (
        <div className="publish-panel" role="dialog" aria-label="Publish story">
          <h2>Story preview</h2>
          <p className="muted">
            Add topics so readers know what your story is about. Publishing
            requires a signed-in account and a configured database.
          </p>
          <div className="chip-row">
            {topics.map((topic) => (
              <button
                key={topic}
                type="button"
                className={draft.topics.includes(topic) ? "chip chip-selected" : "chip"}
                onClick={() => toggleTopic(topic)}
                aria-pressed={draft.topics.includes(topic)}
              >
                {topic}
              </button>
            ))}
          </div>
          <label className="check-row">
            <input
              type="checkbox"
              checked={draft.memberOnly}
              onChange={(e) => setDraft((d) => ({ ...d, memberOnly: e.target.checked }))}
            />
            Member-only story (payments are feature-flagged off at launch)
          </label>
          <label className="field-row">
            License
            <select
              value={draft.license}
              onChange={(e) => setDraft((d) => ({ ...d, license: e.target.value }))}
            >
              <option value="all-rights-reserved">All rights reserved</option>
              <option value="cc-by">CC BY</option>
              <option value="cc-by-sa">CC BY-SA</option>
              <option value="cc0">CC0 / public domain</option>
            </select>
          </label>
          <div className="publish-actions">
            <button type="button" className="btn btn-outline" onClick={() => setShowPublish(false)}>
              Keep editing
            </button>
            <button type="button" className="btn btn-green" onClick={() => submit(true)}>
              Publish now
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
