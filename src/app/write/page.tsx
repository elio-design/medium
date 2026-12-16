import type { Metadata } from "next";
import Editor from "@/components/Editor";
import { getCurrentUser } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getDbPublications, getDbTopics } from "@/lib/db-content";
import { samplePublications, sampleTopics } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Write" };
export const dynamic = "force-dynamic";

export default async function WritePage() {
  const user = await getCurrentUser();
  const [dbTopics, dbPubs] = await Promise.all([getDbTopics(20), getDbPublications()]);
  const topics = dbTopics ? dbTopics.map((t) => t.name) : sampleTopics;
  let publications = (dbPubs ?? samplePublications).map((p) => ({ slug: p.slug, name: p.name, member: false }));
  const db = getDb();
  if (db && user) {
    const memberships = await db.publicationMember.findMany({
      where: { userId: user.id },
      select: { publication: { select: { slug: true } } },
    }).catch(() => []);
    const mine = new Set(memberships.map((m) => m.publication.slug));
    publications = publications.map((p) => ({ ...p, member: mine.has(p.slug) }));
  }
  return <Editor topics={topics} publications={publications} />;
}
