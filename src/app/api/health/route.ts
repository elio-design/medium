import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { flags } from "@/lib/flags";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  let database: "ok" | "not_configured" | "error" = "not_configured";
  if (db) {
    try {
      await db.$queryRaw`SELECT 1`;
      database = "ok";
    } catch {
      database = "error";
    }
  }
  const ok = database !== "error";
  return NextResponse.json(
    {
      status: ok ? "ok" : "degraded",
      database,
      features: { payments: flags.payments },
      timestamp: new Date().toISOString(),
    },
    { status: ok ? 200 : 503 },
  );
}
