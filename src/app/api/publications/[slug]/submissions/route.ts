import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, readJson, validationError } from "@/lib/api";
import { getDb } from "@/lib/db";
import { publicationRole } from "@/lib/publications";
import { submissionSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in first.");
  const { slug } = await params;
  const access = await publicationRole(db, slug, user.id);
  if (!access) return jsonError(404, "not_found", "Publication not found.");
  if (access.role !== "OWNER" && access.role !== "EDITOR") return jsonError(403, "forbidden", "Editors only.");
  const submissions = await db.submission.findMany({
    where: { publicationId: access.publicationId },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
    select: {
      id: true, status: true, note: true, createdAt: true,
      post: { select: { slug: true, title: true, subtitle: true, status: true } },
      submittedBy: { select: { name: true, username: true } },
    },
  });
  return NextResponse.json({ submissions });
}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in first.");
  const { slug } = await params;
  const publication = await db.publication.findUnique({ where: { slug }, select: { id: true } });
  if (!publication) return jsonError(404, "not_found", "Publication not found.");
  const parsed = submissionSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const post = await db.post.findUnique({ where: { slug: parsed.data.postSlug }, select: { id: true, authorId: true, deletedAt: true } });
  if (!post || post.deletedAt) return jsonError(404, "not_found", "Story not found.");
  if (post.authorId !== user.id) return jsonError(403, "forbidden", "You can only submit your own stories.");
  const submission = await db.submission.upsert({
    where: { postId_publicationId: { postId: post.id, publicationId: publication.id } },
    create: { postId: post.id, publicationId: publication.id, submittedById: user.id },
    update: { status: "PENDING", note: null, reviewedById: null },
    select: { id: true, status: true },
  });
  return NextResponse.json({ submission }, { status: 201 });
}
