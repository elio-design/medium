import { PrismaClient } from "@prisma/client";
import { isDatabaseConfigured } from "./env";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Lazily-created Prisma singleton. Returns null when DATABASE_URL is not
 * configured so builds and the demo UI never require a live database;
 * API routes check for null and respond 503.
 */
export function getDb(): PrismaClient | null {
  if (!isDatabaseConfigured) return null;
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
  }
  return globalForPrisma.prisma;
}
