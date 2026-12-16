import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, readJson, validationError } from "@/lib/api";
import { getDb } from "@/lib/db";
import { invalidatePublicContent } from "@/lib/db-content";
import { reviewSubmissionSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in first.");
  const { id } = await params;
  const submission = await db.submission.findUnique({
    where: { id },
    select: { id: true, postId: true, publicationId: true, publication: { select: { ownerId: true, members: { where: { userId: user.id }, select: { role: true } } } } },
  });
  if (!submission) return jsonError(404, "not_found", "Submission not found.");
  const role = submission.publication.ownerId === user.id ? "OWNER" : submission.publication.members[0]?.role;
  if (role !== "OWNER" && role !== "EDITOR") return jsonError(403, "forbidden", "Editors only.");
  const parsed = reviewSubmissionSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const approve = parsed.data.action === "approve";
  await db.$transaction(async (tx) => {
    await tx.submission.update({
      where: { id },
      data: { status: approve ? "APPROVED" : "REJECTED", note: parsed.data.note ?? null, reviewedById: user.id },
    });
    if (approve) {
      await tx.post.update({
        where: { id: submission.postId },
        data: { publicationId: submission.publicationId, status: "PUBLISHED", publishedAt: new Date() },
      });
    }
  });
  invalidatePublicContent();
  return NextResponse.json({ ok: true, status: approve ? "APPROVED" : "REJECTED" });
}
