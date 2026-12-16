import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, readJson, validationError, rateLimited } from "@/lib/api";
import { getDb } from "@/lib/db";
import { getDbPublications, invalidatePublicContent } from "@/lib/db-content";
import { clientKey, rateLimitCheck } from "@/lib/rate-limit";
import { slugify } from "@/lib/utils";
import { createPublicationSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const publications = await getDbPublications();
  return NextResponse.json({ publications: publications ?? [], source: publications ? "database" : "sample" });
}

export async function POST(request: Request) {
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in or continue as guest to create a publication.");
  const limit = await rateLimitCheck(clientKey(request, "create-publication", user.id), { limit: 10, windowMs: 3600_000 });
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds, "Too many publications. Try again later.");
  const parsed = createPublicationSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const input = parsed.data;
  const base = slugify(input.name) || "publication";
  let slug = base;
  for (let i = 2; await db.publication.findUnique({ where: { slug }, select: { id: true } }); i += 1) slug = `${base}-${i}`;
  const publication = await db.publication.create({
    data: {
      slug, name: input.name, description: input.description || null,
      category: input.category || null, isPremium: input.isPremium,
      monthlyPriceCents: input.isPremium ? input.monthlyPriceCents ?? 500 : null,
      yearlyPriceCents: input.isPremium ? input.yearlyPriceCents ?? 5000 : null,
      ownerId: user.id,
      members: { create: { userId: user.id, role: "OWNER" } },
    },
    select: { id: true, slug: true, name: true },
  });
  invalidatePublicContent();
  return NextResponse.json({ publication }, { status: 201 });
}
