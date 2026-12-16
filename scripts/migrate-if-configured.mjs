import { spawnSync } from "node:child_process";

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

// Run Prisma migrations during deployment builds when a database is
// configured. Migrations need a direct (unpooled) connection, so prefer
// DATABASE_URL_UNPOOLED / POSTGRES_URL_NON_POOLING over the pooled
// DATABASE_URL the app uses at runtime. Without any database URL the
// build proceeds in labeled sample mode.
//
// After migrating, sync labeled sample content on every deploy. The
// seed only creates/updates isSample=true rows and skips any slug or
// username owned by a real row, so writer/guest content is never
// touched; this lets sample enrichment (counts, reading times) reach
// an already-seeded database.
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
// Neon free-tier compute sleeps when idle; the first connection while it
// wakes can fail with P1001 (observed 2026-12-15: build aborted). Retry
// with backoff — migrate deploy is idempotent, so re-running is safe.
let migrate;
for (let attempt = 1; attempt <= 5; attempt++) {
  migrate = spawnSync("npx", ["prisma", "migrate", "deploy"], {
    stdio: "inherit",
    env,
  });
  if (migrate.status === 0) break;
  if (attempt < 5) {
    const waitMs = attempt * 5000;
    console.error(
      `[migrate] Attempt ${attempt} failed; retrying in ${waitMs / 1000}s (database may be waking)...`,
    );
    sleepSync(waitMs);
  }
}
if (migrate.status !== 0) {
  console.error("[migrate] Migration failed after 5 attempts; aborting build.");
  process.exit(migrate.status ?? 1);
}
console.log("[migrate] Migrations applied.");

try {
  console.log("[seed] Syncing labeled sample content (sample rows only)...");
  const seed = spawnSync("npx", ["tsx", "prisma/seed.ts"], {
    stdio: "inherit",
    env,
  });
  if (seed.status !== 0) {
    console.error("[seed] WARNING: sample seed failed; existing content unchanged.");
  } else {
    console.log("[seed] Sample content synced.");
  }
} catch (error) {
  console.error("[seed] WARNING: could not check/seed sample content:", error?.message ?? error);
}
