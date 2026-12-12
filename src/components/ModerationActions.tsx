"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  allowedModerationActions,
  type ModerationAction,
  type ReportStatus,
  type ReportTargetType,
} from "@/lib/moderation-shared";

const LABELS: Record<ModerationAction, string> = {
  reviewing: "Mark reviewing",
  resolve: "Resolve",
  dismiss: "Dismiss",
  hide_content: "Hide content",
  suspend_author: "Suspend author",
};

const CONFIRM: Partial<Record<ModerationAction, string>> = {
  hide_content:
    "Hide this content? It will disappear from feeds, search, and its page. This is a soft delete and can be undone by an operator.",
  suspend_author:
    "Suspend this author? They will be signed out everywhere and unable to use the account. This is a soft delete and can be undone by an operator.",
};

/**
 * Action buttons for one report. Destructive actions ask for
 * confirmation; every action is re-authorized server-side, and the
 * buttons disable while a request is in flight (double-submit safe —
 * the API is idempotent as well).
 */
export default function ModerationActions({
  reportId,
  status,
  targetType,
  targetRemoved,
}: {
  reportId: string;
  status: ReportStatus;
  targetType: ReportTargetType;
  targetRemoved: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<ModerationAction | null>(null);
  const [note, setNote] = useState("");

  const actions = allowedModerationActions(targetType).filter((action) => {
    if (action === "reviewing" && status !== "OPEN") return false;
    if (action === "resolve" && status === "RESOLVED") return false;
    if (action === "dismiss" && status === "DISMISSED") return false;
    if (action === "hide_content" && targetRemoved) return false;
    if (action === "suspend_author" && targetType === "USER" && targetRemoved) return false;
    return true;
  });

  async function act(action: ModerationAction) {
    const confirmation = CONFIRM[action];
    if (confirmation && !window.confirm(confirmation)) return;
    setBusy(action);
    setNote("");
    try {
      const res = await fetch("/api/admin/moderation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, action }),
      });
      const data = (await res.json().catch(() => null)) as
        | { error?: { message?: string } }
        | null;
      if (!res.ok) {
        setNote(data?.error?.message ?? "Action failed. Try again.");
        return;
      }
      router.refresh();
    } catch {
      setNote("Network error — action was not applied.");
    } finally {
      setBusy(null);
    }
  }

  if (actions.length === 0) {
    return <p className="inline-note">No further actions for this report.</p>;
  }

  return (
    <div className="report-actions">
      {actions.map((action) => (
        <button
          key={action}
          type="button"
          disabled={busy !== null}
          aria-busy={busy === action}
          className={
            action === "hide_content" || action === "suspend_author"
              ? "btn btn-sm btn-danger"
              : action === "resolve"
                ? "btn btn-sm btn-green"
                : "btn btn-sm btn-outline"
          }
          onClick={() => void act(action)}
        >
          {busy === action ? "Working…" : LABELS[action]}
        </button>
      ))}
      {note ? (
        <span className="inline-note" role="status">
          {note}
        </span>
      ) : null}
    </div>
  );
}
