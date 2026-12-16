import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, readJson, validationError } from "@/lib/api";
import { getDb } from "@/lib/db";
import { flags } from "@/lib/flags";
import { commissionPercent } from "@/lib/publications";
import { subscriptionSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in first.");
  const subscriptions = await db.subscription.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, targetType: true, tier: true, interval: true, priceCents: true, status: true, provider: true, writer: { select: { username: true, name: true } }, publication: { select: { slug: true, name: true } } },
  });
  return NextResponse.json({ subscriptions, paymentsEnabled: flags.payments });
}

/**
 * Records a subscription intent. While FEATURE_PAYMENTS is off this is a
 * clearly-labeled preview: status stays INCOMPLETE, no charge is made,
 * and premium access is NOT granted by this record.
 */
export async function POST(request: Request) {
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in or continue as guest to subscribe.");
  const parsed = subscriptionSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const input = parsed.data;
  let writerId: string | null = null;
  let publicationId: string | null = null;
  let priceCents = 0;
  if (input.targetType === "writer") {
    const writer = await db.user.findUnique({ where: { username: input.targetId.toLowerCase() }, select: { id: true, deletedAt: true } });
    if (!writer || writer.deletedAt) return jsonError(404, "not_found", "Writer not found.");
    if (writer.id === user.id) return jsonError(422, "invalid", "You cannot subscribe to yourself.");
    writerId = writer.id;
    priceCents = input.tier === "premium" ? (input.interval === "yearly" ? 5000 : 500) : 0;
  } else {
    const pub = await db.publication.findUnique({ where: { slug: input.targetId }, select: { id: true, monthlyPriceCents: true, yearlyPriceCents: true } });
    if (!pub) return jsonError(404, "not_found", "Publication not found.");
    publicationId = pub.id;
    priceCents = input.tier === "premium" ? (input.interval === "yearly" ? pub.yearlyPriceCents ?? 5000 : pub.monthlyPriceCents ?? 500) : 0;
  }
  const existing = await db.subscription.findFirst({
    where: { userId: user.id, targetType: input.targetType, writerId, publicationId, status: { in: ["INCOMPLETE", "ACTIVE", "TRIALING"] } },
    select: { id: true },
  });
  const commission = await commissionPercent(db);
  const data = {
    targetType: input.targetType, writerId, publicationId, tier: input.tier,
    interval: input.interval, priceCents, commissionPercent: commission,
    plan: `${input.targetType}-${input.tier}`,
    provider: flags.payments ? "stripe" : "preview",
    status: flags.payments ? ("INCOMPLETE" as const) : ("INCOMPLETE" as const),
  };
  const subscription = existing
    ? await db.subscription.update({ where: { id: existing.id }, data, select: { id: true, status: true, priceCents: true } })
    : await db.subscription.create({ data: { userId: user.id, ...data }, select: { id: true, status: true, priceCents: true } });
  return NextResponse.json({
    subscription,
    paymentsEnabled: flags.payments,
    message: flags.payments
      ? "Subscription recorded; checkout is not wired yet, so nothing was charged."
      : "Preview only: payments are not enabled yet, so nothing was charged and premium access is not granted.",
    revenueSplit: { creatorPercent: 100 - commission, platformPercent: commission },
  }, { status: 201 });
}
