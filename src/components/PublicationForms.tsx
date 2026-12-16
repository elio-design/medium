"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

async function postJson(url: string, body: unknown, method = "POST") {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => null) as { error?: { message?: string }; publication?: { slug: string }; message?: string } | null;
  return { ok: res.ok, data };
}

export function CreatePublicationForm() {
  const router = useRouter();
  const [note, setNote] = useState("");
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const { ok, data } = await postJson("/api/publications", {
      name: fd.get("name"), description: fd.get("description"), category: fd.get("category"),
      isPremium: fd.get("isPremium") === "on",
      monthlyPriceCents: Math.round(Number(fd.get("monthly") || 5) * 100),
      yearlyPriceCents: Math.round(Number(fd.get("yearly") || 50) * 100),
    });
    if (ok && data?.publication) router.push(`/publication/${data.publication.slug}`);
    else setNote(data?.error?.message ?? "Could not create publication. Sign in or continue as guest.");
  }
  return (
    <form className="pub-form" onSubmit={onSubmit}>
      <h2>Start a publication</h2>
      <label>Name<input name="name" required maxLength={80} placeholder="The Workshop" /></label>
      <label>Description<textarea name="description" maxLength={500} rows={3} placeholder="What does this publication publish?" /></label>
      <label>Category<input name="category" maxLength={50} placeholder="Technology" /></label>
      <label className="check-row"><input type="checkbox" name="isPremium" /> Premium publication (paid subscriptions, preview)</label>
      <div className="form-grid">
        <label>Monthly price (USD)<input name="monthly" type="number" min="0" step="1" defaultValue="5" /></label>
        <label>Yearly price (USD)<input name="yearly" type="number" min="0" step="1" defaultValue="50" /></label>
      </div>
      <button className="btn btn-green" type="submit">Create publication</button>
      {note ? <p role="status" className="inline-note">{note}</p> : null}
    </form>
  );
}

export function PublicationSettingsForm({ slug, name, description, category, isPremium, monthlyPriceCents, yearlyPriceCents }: {
  slug: string; name: string; description: string; category: string; isPremium: boolean;
  monthlyPriceCents?: number | null; yearlyPriceCents?: number | null;
}) {
  const router = useRouter();
  const [note, setNote] = useState("");
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const { ok, data } = await postJson(`/api/publications/${slug}`, {
      name: fd.get("name"), description: fd.get("description"), category: fd.get("category"),
      isPremium: fd.get("isPremium") === "on",
      monthlyPriceCents: Math.round(Number(fd.get("monthly") || 0) * 100),
      yearlyPriceCents: Math.round(Number(fd.get("yearly") || 0) * 100),
    }, "PATCH");
    setNote(ok ? "Settings saved." : data?.error?.message ?? "Could not save.");
    if (ok) router.refresh();
  }
  return (
    <form className="pub-form" onSubmit={onSubmit}>
      <h2>Publication settings</h2>
      <label>Name<input name="name" required maxLength={80} defaultValue={name} /></label>
      <label>Description<textarea name="description" maxLength={500} rows={3} defaultValue={description} /></label>
      <label>Category<input name="category" maxLength={50} defaultValue={category} /></label>
      <label className="check-row"><input type="checkbox" name="isPremium" defaultChecked={isPremium} /> Premium publication</label>
      <div className="form-grid">
        <label>Monthly (USD)<input name="monthly" type="number" min="0" step="1" defaultValue={(monthlyPriceCents ?? 500) / 100} /></label>
        <label>Yearly (USD)<input name="yearly" type="number" min="0" step="1" defaultValue={(yearlyPriceCents ?? 5000) / 100} /></label>
      </div>
      <p className="muted">Revenue split: you keep 75%, platform 25% (admin-configurable). Payments preview only.</p>
      <button className="btn btn-green" type="submit">Save settings</button>
      {note ? <p role="status" className="inline-note">{note}</p> : null}
    </form>
  );
}

export function AddMemberForm({ slug }: { slug: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const { ok, data } = await postJson(`/api/publications/${slug}/members`, { username: fd.get("username"), role: fd.get("role") });
    setNote(ok ? "Member added." : data?.error?.message ?? "Could not add member.");
    if (ok) router.refresh();
  }
  return (
    <form className="pub-form pub-form-inline" onSubmit={onSubmit}>
      <h3>Add writer or editor</h3>
      <label>Username<input name="username" required maxLength={60} placeholder="maya-chen" /></label>
      <label>Role<select name="role"><option value="WRITER">Writer</option><option value="EDITOR">Editor</option></select></label>
      <button className="btn btn-outline btn-sm" type="submit">Add member</button>
      {note ? <p role="status" className="inline-note">{note}</p> : null}
    </form>
  );
}

export function ReviewButtons({ submissionId }: { submissionId: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [text, setText] = useState("");
  async function review(action: "approve" | "reject") {
    const { ok, data } = await postJson(`/api/submissions/${submissionId}`, { action, note: text || undefined }, "PATCH");
    setNote(ok ? (action === "approve" ? "Approved and published." : "Rejected.") : data?.error?.message ?? "Could not review.");
    if (ok) router.refresh();
  }
  return (
    <span className="review-actions">
      <input aria-label="Review note" placeholder="Note (optional)" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} />
      <button type="button" className="btn btn-green btn-sm" onClick={() => review("approve")}>Approve</button>
      <button type="button" className="btn btn-outline btn-sm" onClick={() => review("reject")}>Reject</button>
      {note ? <span role="status" className="inline-note">{note}</span> : null}
    </span>
  );
}

export function CommissionForm({ initial }: { initial: number }) {
  const [value, setValue] = useState(initial);
  const [note, setNote] = useState("");
  async function save() {
    const { ok, data } = await postJson("/api/admin/overview", { commissionPercent: value }, "PATCH");
    setNote(ok ? `Saved. Creators keep ${100 - value}%.` : data?.error?.message ?? "Could not save.");
  }
  return (
    <div className="pub-form">
      <h2>Platform commission</h2>
      <label>Platform share (%)<input type="number" min="0" max="90" value={value} onChange={(e) => setValue(Number(e.target.value))} /></label>
      <p className="muted">Writers/publications keep {100 - value}%.</p>
      <button type="button" className="btn btn-green btn-sm" onClick={save}>Save commission</button>
      {note ? <p role="status" className="inline-note">{note}</p> : null}
    </div>
  );
}
