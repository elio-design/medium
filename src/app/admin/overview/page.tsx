import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CommissionForm } from "@/components/PublicationForms";
import { getCurrentUser } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { commissionPercent } from "@/lib/publications";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin overview", robots: { index: false } };

export default async function AdminOverviewPage() {
  const db = getDb();
  const user = await getCurrentUser();
  if (!db || !user) notFound();
  const row = await db.user.findUnique({ where: { id: user.id }, select: { role: true, deletedAt: true } });
  if (!row || row.deletedAt || row.role !== "ADMIN") notFound();
  const [users, publications, posts, subscriptions, transactions, commission] = await Promise.all([
    db.user.count({ where: { deletedAt: null } }),
    db.publication.count(),
    db.post.count({ where: { deletedAt: null } }),
    db.subscription.findMany({ orderBy: { createdAt: "desc" }, take: 50, select: { id: true, targetType: true, tier: true, interval: true, priceCents: true, status: true, provider: true, commissionPercent: true, user: { select: { username: true } }, writer: { select: { username: true } }, publication: { select: { slug: true } } } }),
    db.paymentEvent.findMany({ orderBy: { createdAt: "desc" }, take: 20, select: { id: true, provider: true, type: true, createdAt: true } }),
    commissionPercent(db),
  ]);
  return (
    <div className="page page-wide">
      <h1>Admin overview</h1>
      <p className="page-lede">{users} users · {publications} publications · {posts} stories · creators keep {100 - commission}%, platform {commission}%.</p>
      <CommissionForm initial={commission} />
      <h2>Subscriptions (preview records)</h2>
      {subscriptions.length === 0 ? <p className="muted">No subscription records yet. Payments are feature-flagged off; records here are preview intents, not charges.</p> : (
        <div className="queue-wrap"><table className="queue-table">
          <thead><tr><th>Subscriber</th><th>Target</th><th>Tier</th><th>Price</th><th>Status</th><th>Provider</th></tr></thead>
          <tbody>{subscriptions.map((s) => (
            <tr key={s.id}><td>@{s.user.username ?? "—"}</td><td>{s.targetType}: {s.writer?.username ?? s.publication?.slug ?? "platform"}</td><td>{s.tier} · {s.interval}</td><td>${(s.priceCents / 100).toFixed(2)}</td><td>{s.status.toLowerCase()}</td><td>{s.provider}</td></tr>
          ))}</tbody>
        </table></div>
      )}
      <h2>Transactions</h2>
      {transactions.length === 0 ? <p className="muted">No payment events. Nothing has been charged.</p> : (
        <div className="queue-wrap"><table className="queue-table"><thead><tr><th>Provider</th><th>Type</th><th>When</th></tr></thead>
        <tbody>{transactions.map((t) => <tr key={t.id}><td>{t.provider}</td><td>{t.type}</td><td>{t.createdAt.toISOString().slice(0, 10)}</td></tr>)}</tbody></table></div>
      )}
    </div>
  );
}
