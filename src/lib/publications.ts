import type { PrismaClient } from "@prisma/client";

/** Role of a user in a publication, or null. Owner counts as OWNER. */
export async function publicationRole(db: PrismaClient, slug: string, userId: string) {
  const pub = await db.publication.findUnique({
    where: { slug },
    select: { id: true, ownerId: true, members: { where: { userId }, select: { role: true } } },
  });
  if (!pub) return null;
  const role = pub.ownerId === userId ? "OWNER" : pub.members[0]?.role ?? null;
  return { publicationId: pub.id, role };
}

export const COMMISSION_DEFAULT = 25; // platform share; writers/publications keep 75%

export async function commissionPercent(db: PrismaClient): Promise<number> {
  const row = await db.platformSetting.findUnique({ where: { key: "commissionPercent" } }).catch(() => null);
  const value = row ? Number(row.value) : NaN;
  return Number.isFinite(value) && value >= 0 && value <= 90 ? value : COMMISSION_DEFAULT;
}
