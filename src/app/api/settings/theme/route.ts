import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, readJson, validationError, rateLimited } from "@/lib/api";
import { getDb } from "@/lib/db";
import { clientKey, rateLimitCheck } from "@/lib/rate-limit";
import { themeUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * Persist the signed-in user's theme preference (Settings → Appearance).
 * The cookie applies the theme instantly on this device; this stores
 * it on the account so other devices/sessions pick it up.
 */
export async function POST(request: Request) {
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in to save your theme.");

  const limit = await rateLimitCheck(clientKey(request, "settings-theme", user.id), {
    limit: 60,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds, "Too many updates. Try again later.");

  const parsed = themeUpdateSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);

  await db.userSettings.upsert({
    where: { userId: user.id },
    create: { userId: user.id, theme: parsed.data.theme },
    update: { theme: parsed.data.theme },
  });
  return NextResponse.json({ theme: parsed.data.theme });
}
