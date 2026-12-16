import { PrismaClient } from "@prisma/client";
import { env, isDatabaseConfigured } from "./env";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Neon pooled URLs (host contains "-pooler") go through PgBouncer in
 * transaction mode. Prisma needs pgbouncer=true there (disables prepared
 * statements, which PgBouncer transaction pooling cannot hold) and a
 * small connection_limit per serverless instance, or concurrent
 * functions exhaust the pool and queue. Direct URLs are left untouched.
 */
export function pooledDatabaseUrl(raw: string): string {
  try {
    const url = new URL(raw);
    if (!url.hostname.includes("-pooler")) return raw;
    if (!url.searchParams.has("pgbouncer")) {
      url.searchParams.set("pgbouncer", "true");
    }
    if (!url.searchParams.has("connection_limit")) {
      url.searchParams.set("connection_limit", "1");
    }
    if (!url.searchParams.has("pool_timeout")) {
      url.searchParams.set("pool_timeout", "20");
    }
    return url.toString();
  } catch {
    return raw;
  }
}

/**
 * Lazily-created Prisma singleton. Returns null when DATABASE_URL is not
 * configured so builds and the demo UI never require a live database;
 * API routes check for null and respond 503.
 */
export function getDb(): PrismaClient | null {
  if (!isDatabaseConfigured || !env.DATABASE_URL) return null;
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      datasources: { db: { url: pooledDatabaseUrl(env.DATABASE_URL) } },
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
  }
  return globalForPrisma.prisma;
}
