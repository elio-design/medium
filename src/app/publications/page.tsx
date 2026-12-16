import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { CreatePublicationForm } from "@/components/PublicationForms";

import { Avatar } from "@/components/StoryCard";
import { getDbPublications, type DbPublicationSummary } from "@/lib/db-content";
import { samplePublications, samplePosts } from "@/lib/sample-data";
import { formatCount, priceLabel } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Publications", description: "Discover publications on Inkwell." };

function sampleDirectory(): DbPublicationSummary[] {
  return samplePublications.map((pub) => ({
    name: pub.name, slug: pub.slug, description: pub.description,
    followers: pub.followers, isSample: true, following: false,
    category: pub.category, isPremium: pub.isPremium,
    monthlyPriceCents: pub.monthlyPriceCents, yearlyPriceCents: pub.yearlyPriceCents,
    coverUrl: pub.coverImageUrl, createdAt: pub.createdAt,
    storyCount: samplePosts.filter((p) => p.publication === pub.name).length,
    memberCount: pub.memberUsernames.length,
  }));
}

function Card({ pub }: { pub: DbPublicationSummary }) {
  return (
    <article className="pub-card">
      {pub.coverUrl ? (
        <Link href={`/publication/${pub.slug}`} className="pub-card-cover">
          <Image src={pub.coverUrl} alt="" width={640} height={360} sizes="(max-width: 720px) 100vw, 360px" className="cover-photo" />
        </Link>
      ) : null}
      <div className="pub-card-body">
        <p className="story-byline"><Avatar name={pub.name} color="#111" /> <span className="muted">{pub.category ?? "Publication"}{pub.isSample ? " · sample" : ""}</span>
          <span className={pub.isPremium ? "badge badge-premium" : "badge"}>{pub.isPremium ? `Premium · ${priceLabel(pub.monthlyPriceCents)}/mo` : "Free"}</span></p>
        <h3><Link href={`/publication/${pub.slug}`}>{pub.name}</Link></h3>
        <p className="muted">{pub.description}</p>
        <p className="story-meta"><span>{formatCount(pub.followers)} followers</span><span aria-hidden="true">·</span><span>{pub.storyCount ?? 0} stories</span><span aria-hidden="true">·</span><span>{pub.memberCount ?? 0} writers</span></p>
      </div>
    </article>
  );
}

export default async function PublicationsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const { q = "", category = "" } = await searchParams;
  const fromDb = await getDbPublications();
  const all = fromDb && fromDb.length ? fromDb : sampleDirectory();
  const categories = [...new Set(all.map((p) => p.category).filter(Boolean))] as string[];
  const filtered = all.filter((p) =>
    (!category || p.category === category) &&
    (!q || `${p.name} ${p.description} ${p.category ?? ""}`.toLowerCase().includes(q.toLowerCase())));
  const featured = [...filtered].sort((a, b) => b.followers - a.followers).slice(0, 3);
  const recent = [...filtered].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")).slice(0, 3);
  return (
    <div className="page page-wide">
      <h1>Publications</h1>
      <p className="page-lede">Independent magazines and teams publishing on Inkwell — free and premium.</p>
      <form className="directory-search" action="/publications" method="get" role="search">
        <label className="sr-only" htmlFor="pub-q">Search publications</label>
        <input id="pub-q" name="q" defaultValue={q} placeholder="Search publications…" />
        <label className="sr-only" htmlFor="pub-cat">Category</label>
        <select id="pub-cat" name="category" defaultValue={category}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button className="btn btn-green btn-sm" type="submit">Search</button>
      </form>
      <div className="chip-row">
        <Link href="/publications" className={!category ? "chip chip-selected" : "chip"}>All</Link>
        {categories.map((c) => <Link key={c} href={`/publications?category=${encodeURIComponent(c)}`} className={category === c ? "chip chip-selected" : "chip"}>{c}</Link>)}
      </div>
      {filtered.length === 0 ? <div className="empty-state"><h2>No publications found</h2><p>Try another search or category.</p></div> : (
        <>
          <h2 className="landing-heading">Featured</h2>
          <div className="pub-grid">{featured.map((pub) => <Card key={pub.slug} pub={pub} />)}</div>
          <h2 className="landing-heading">Recently launched</h2>
          <div className="pub-grid">{recent.map((pub) => <Card key={pub.slug} pub={pub} />)}</div>
          <h2 className="landing-heading">All publications</h2>
          <div className="pub-grid">{filtered.map((pub) => <Card key={pub.slug} pub={pub} />)}</div>
        </>
      )}
      <CreatePublicationForm />
    </div>
  );
}
