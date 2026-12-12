"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function MarkReadButton({
  ids,
  label,
}: {
  /** Omit to mark all of the signed-in user's notifications read. */
  ids?: string[];
  label: string;
}) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function markRead() {
    setBusy(true);
    setNote("");
    try {
      const res = await fetch("/api/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ids ? { ids } : { all: true }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as
          | { error?: { message?: string } }
          | null;
        setNote(data?.error?.message ?? "Could not update notifications.");
        return;
      }
      router.refresh();
    } catch {
      setNote("Network error — please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="follow-wrap">
      <button
        type="button"
        className="btn btn-outline btn-sm"
        onClick={markRead}
        disabled={busy}
      >
        {label}
      </button>
      {note ? (
        <span className="inline-note" role="status">
          {note}
        </span>
      ) : null}
    </span>
  );
}
