"use client";
import { useState } from "react";
import { priceLabel } from "@/lib/utils";

export default function SubscribePanel({
  targetType, targetId, name, monthlyPriceCents = 500, yearlyPriceCents = 5000,
}: {
  targetType: "writer" | "publication"; targetId: string; name: string;
  monthlyPriceCents?: number | null; yearlyPriceCents?: number | null;
}) {
  const [interval, setInterval] = useState<"monthly" | "yearly">("monthly");
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  async function subscribe(tier: "free" | "premium") {
    setNote("Recording…");
    try {
      const res = await fetch("/api/subscriptions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, targetId, tier, interval }),
      });
      const data = await res.json().catch(() => null) as { message?: string; error?: { message?: string } } | null;
      if (res.ok) { setDone(true); setNote(data?.message ?? "Subscription recorded (preview)."); }
      else setNote(data?.error?.message ?? "Sign in or continue as guest first.");
    } catch { setNote("Network error — nothing was recorded."); }
  }
  return (
    <section className="subscribe-panel" aria-label={`Subscribe to ${name}`}>
      <h2>Subscribe to {name}</h2>
      <div className="tier-row">
        <div className="tier-card">
          <h3>Free</h3><p className="tier-price">$0</p>
          <p className="muted">Public stories and updates.</p>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => subscribe("free")}>Subscribe free</button>
        </div>
        <div className="tier-card tier-premium">
          <h3>Premium</h3>
          <p className="tier-price">{priceLabel(interval === "monthly" ? monthlyPriceCents : yearlyPriceCents)}<span className="muted">/{interval === "monthly" ? "month" : "year"}</span></p>
          <p className="muted">Member-only stories. Creator keeps 75%, platform 25%.</p>
          <div className="chip-row" role="group" aria-label="Billing interval">
            {(["monthly", "yearly"] as const).map((i) => (
              <button key={i} type="button" className={interval === i ? "chip chip-selected" : "chip"} aria-pressed={interval === i} onClick={() => setInterval(i)}>{i === "monthly" ? "Monthly" : "Yearly"}</button>
            ))}
          </div>
          <button type="button" className="btn btn-green btn-sm" onClick={() => subscribe("premium")}>{done ? "Recorded (preview)" : "Subscribe"}</button>
        </div>
      </div>
      <p className="muted">Checkout preview — payments are not enabled yet, so subscribing charges nothing and does not unlock premium stories.</p>
      {note ? <p role="status" className="inline-note">{note}</p> : null}
    </section>
  );
}
