import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, readJson, validationError } from "@/lib/api";
import { getDb } from "@/lib/db";
import { commissionPercent } from "@/lib/publications";
import { commissionSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const db = getDb();
  if (!db) return { error: databaseNotConfigured() };
  const user = await getCurrentUser();
  if (!user) return { error: jsonError(401, "unauthorized", "Sign in first.") };
  // Fresh role read from the database row (never a session claim).
  const row = await db.user.findUnique({ where: { id: user.id }, select: { role: true, deletedAt: true } });
  if (!row || row.deletedAt || row.role !== "ADMIN") return { error: jsonError(404, "not_found", "Not found.") };
  return { db, user };
}

export async function GET() {
  const { db, error } = await requireAdmin();
  if (error || !db) return error;
  const [users, publications, subscriptions, payments, commission] = await Promise.all([
    db.user.count({ where: { deletedAt: null } }),
    db.publication.count(),
    db.subscription.findMany({ orderBy: { createdAt: "desc" }, take: 50, select: { id: true, targetType: true, tier: true, interval: true, priceCents: true, status: true, provider: true, commissionPercent: true, createdAt: true, user: { select: { username: true } }, writer: { select: { username: true } }, publication: { select: { slug: true } } } }),
    db.paymentEvent.findMany({ orderBy: { createdAt: "desc" }, take: 20, select: { id: true, provider: true, type: true, createdAt: true } }),
    commissionPercent(db),
  ]);
  return NextResponse.json({ users, publications, subscriptions, transactions: payments, commissionPercent: commission, creatorPercent: 100 - commission });
}

export async function PATCH(request: Request) {
  const { db, error } = await requireAdmin();
  if (error || !db) return error;
  const parsed = commissionSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  await db.platformSetting.upsert({
    where: { key: "commissionPercent" },
    create: { key: "commissionPercent", value: String(parsed.data.commissionPercent) },
    update: { value: String(parsed.data.commissionPercent) },
  });
  return NextResponse.json({ commissionPercent: parsed.data.commissionPercent, creatorPercent: 100 - parsed.data.commissionPercent });
}
