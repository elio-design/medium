import { spawnSync } from "node:child_process";

// Run Prisma migrations during deployment builds when a database is
// configured. Migrations need a direct (unpooled) connection, so prefer
// DATABASE_URL_UNPOOLED / POSTGRES_URL_NON_POOLING over the pooled
// DATABASE_URL the app uses at runtime. Without any database URL the
// build proceeds in labeled sample mode.
const directUrl =
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.DATABASE_URL;

if (!directUrl) {
  console.log("[migrate] No database URL configured; skipping migrations.");
  process.exit(0);
}

console.log("[migrate] Applying Prisma migrations (direct connection)...");
const result = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: directUrl },
});

if (result.status !== 0) {
  console.error("[migrate] Migration failed; aborting build.");
  process.exit(result.status ?? 1);
}
console.log("[migrate] Migrations applied.");
