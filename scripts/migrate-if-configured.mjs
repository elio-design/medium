import { spawnSync } from "node:child_process";

// Run Prisma migrations during deployment builds when a database is
// configured. Migrations need a direct (unpooled) connection, so prefer
// DATABASE_URL_UNPOOLED / POSTGRES_URL_NON_POOLING over the pooled
// DATABASE_URL the app uses at runtime. Without any database URL the
// build proceeds in labeled sample mode.
//
// After migrating, seed labeled sample content ONLY if the posts table
// is completely empty (fresh database). Existing content — sample or
// real — is never touched, so redeploys cannot overwrite writers' work.
// A seed failure is logged loudly but does not fail the build: a content
// problem should not brick deployment of a working site; the empty-state
// UI and /api/health still report honestly.
const directUrl =
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.DATABASE_URL;

if (!directUrl) {
  console.log("[migrate] No database URL configured; skipping migrations.");
  process.exit(0);
}

const env = { ...process.env, DATABASE_URL: directUrl };

console.log("[migrate] Applying Prisma migrations (direct connection)...");
const migrate = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  env,
});
if (migrate.status !== 0) {
  console.error("[migrate] Migration failed; aborting build.");
  process.exit(migrate.status ?? 1);
}
console.log("[migrate] Migrations applied.");

try {
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient({ datasources: { db: { url: directUrl } } });
  try {
    const postCount = await prisma.post.count();
    if (postCount > 0) {
      console.log(`[seed] ${postCount} post(s) already exist; skipping sample seed.`);
    } else {
      console.log("[seed] Empty database; seeding labeled sample content...");
      const seed = spawnSync("npx", ["tsx", "prisma/seed.ts"], {
        stdio: "inherit",
        env,
      });
      if (seed.status !== 0) {
        console.error("[seed] WARNING: sample seed failed; site will deploy with empty states.");
      } else {
        console.log("[seed] Sample content seeded.");
      }
    }
  } finally {
    await prisma.$disconnect();
  }
} catch (error) {
  console.error("[seed] WARNING: could not check/seed sample content:", error?.message ?? error);
}
