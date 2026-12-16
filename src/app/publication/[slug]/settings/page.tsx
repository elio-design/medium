import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AddMemberForm, PublicationSettingsForm, ReviewButtons } from "@/components/PublicationForms";
import { getCurrentUser } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { publicationRole } from "@/lib/publications";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Manage publication", robots: { index: false } };

export default async function PublicationSettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = getDb();
  const user = await getCurrentUser();
  if (!db || !user) {
    return <div className="page"><h1>Manage publication</h1><p className="page-lede">Sign in or continue as guest, then open this page from your publication.</p><Link href="/signin" className="btn btn-green">Sign in</Link></div>;
  }
  const access = await publicationRole(db, slug, user.id);
  if (!access || !access.role) notFound();
  if (access.role !== "OWNER" && access.role !== "EDITOR") notFound();
  const [publication, submissions] = await Promise.all([
    db.publication.findUnique({ where: { id: access.publicationId }, include: { members: { include: { user: { select: { name: true, username: true } } }, orderBy: { createdAt: "asc" } } } }),
    db.submission.findMany({
      where: { publicationId: access.publicationId },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 100,
      select: { id: true, status: true, note: true, createdAt: true, post: { select: { slug: true, title: true, subtitle: true } }, submittedBy: { select: { name: true, username: true } } },
    }),
  ]);
  if (!publication) notFound();
  return (
    <div className="page">
      <p className="muted"><Link href={`/publication/${slug}`}>← {publication.name}</Link></p>
      <h1>Manage {publication.name}</h1>
      <p className="page-lede">Your role: {access.role.toLowerCase()}. Review submissions, manage writers and editors{access.role === "OWNER" ? ", and publication settings" : ""}.</p>

      <section aria-label="Submission queue">
        <h2>Submission queue</h2>
        {submissions.length === 0 ? <div className="empty-state"><h3>No submissions yet</h3><p>Writers can submit stories to {publication.name} from the publish panel.</p></div> : (
          <div className="queue-wrap"><table className="queue-table">
            <thead><tr><th>Story</th><th>Writer</th><th>Status</th><th>Review</th></tr></thead>
            <tbody>{submissions.map((sub) => (
              <tr key={sub.id}>
                <td><Link href={`/article/${sub.post.slug}`}>{sub.post.title}</Link>{sub.post.subtitle ? <div className="muted">{sub.post.subtitle}</div> : null}{sub.note ? <div className="muted">Note: {sub.note}</div> : null}</td>
                <td>{sub.submittedBy.name ?? sub.submittedBy.username}</td>
                <td><span className="badge">{sub.status.toLowerCase()}</span></td>
                <td>{sub.status === "PENDING" ? <ReviewButtons submissionId={sub.id} /> : <span className="muted">Reviewed</span>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>

      <section aria-label="Members">
        <h2>Writers &amp; editors</h2>
        {publication.members.map((m) => (
          <div key={m.id} className="list-row"><div><h3>{m.user.name ?? m.user.username}</h3><p>@{m.user.username} · {m.role.toLowerCase()}</p></div></div>
        ))}
        <AddMemberForm slug={slug} />
      </section>

      {access.role === "OWNER" ? (
        <PublicationSettingsForm slug={slug} name={publication.name} description={publication.description ?? ""} category={publication.category ?? ""} isPremium={publication.isPremium} monthlyPriceCents={publication.monthlyPriceCents} yearlyPriceCents={publication.yearlyPriceCents} />
      ) : null}
    </div>
  );
}
