"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** "Continue as guest" — creates/reuses a guest session, then navigates. */
export default function GuestButton({
  redirectTo = "/home",
  className = "btn btn-outline",
  label = "Continue as guest",
}: {
  redirectTo?: string;
  className?: string;
  label?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enter() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/guest", { method: "POST" });
      if (!res.ok) throw new Error("guest entry failed");
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("Guest mode is unavailable right now. Please try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={enter} disabled={busy}>
        {busy ? "Entering…" : label}
      </button>
      {error ? (
        <span className="muted" role="alert" style={{ fontSize: 13 }}>
          {error}
        </span>
      ) : null}
    </>
  );
}

/** Exit guest mode from the account menu. */
export function ExitGuestButton({ className }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function exit() {
    setBusy(true);
    try {
      await fetch("/api/auth/guest", { method: "DELETE" });
    } finally {
      router.push("/");
      router.refresh();
    }
  }
  return (
    <button type="button" className={className} onClick={exit} disabled={busy}>
      {busy ? "Exiting…" : "Exit guest mode"}
    </button>
  );
}
