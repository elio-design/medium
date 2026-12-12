import type { PrismaClient } from "@prisma/client";

/** UI links use slugs; API clients may use ids. Accept either. */
export async function resolvePost(db: PrismaClient, idOrSlug: string) {
  return db.post.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }], deletedAt: null },
  });
}
