import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, readJson, validationError } from "@/lib/api";
import { getDb } from "@/lib/db";
import { invalidatePublicContent } from "@/lib/db-content";
import { publicationRole } from "@/lib/publications";
import { updatePublicationSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in first.");
  const { slug } = await params;
  const access = await publicationRole(db, slug, user.id);
  if (!access) return jsonError(404, "not_found", "Publication not found.");
  if (access.role !== "OWNER") return jsonError(403, "forbidden", "Only the owner can change publication settings.");
  const parsed = updatePublicationSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const input = parsed.data;
  const publication = await db.publication.update({
    where: { id: access.publicationId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description || null } : {}),
      ...(input.category !== undefined ? { category: input.category || null } : {}),
      ...(input.isPremium !== undefined ? { isPremium: input.isPremium } : {}),
      ...(input.monthlyPriceCents !== undefined ? { monthlyPriceCents: input.monthlyPriceCents } : {}),
      ...(input.yearlyPriceCents !== undefined ? { yearlyPriceCents: input.yearlyPriceCents } : {}),
    },
    select: { slug: true, name: true },
  });
  invalidatePublicContent();
  return NextResponse.json({ publication });
}
