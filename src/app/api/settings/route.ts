import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, readJson, validationError, rateLimited } from "@/lib/api";
import { getDb } from "@/lib/db";
import { invalidatePublicContent } from "@/lib/db-content";
import { getDbSettings } from "@/lib/db-content";
import { clientKey, rateLimitCheck } from "@/lib/rate-limit";
import { updateSettingsSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** The signed-in user's own settings. There is no way to read anyone else's. */
export async function GET() {
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in to view settings.");
  const settings = await getDbSettings(user.id);
  if (!settings) return jsonError(404, "not_found", "Account not found.");
  return NextResponse.json({ settings });
}

/**
 * Update the signed-in user's profile + settings. Email is the auth identity
 * and is deliberately not changeable here.
 */
export async function PATCH(request: Request) {
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in to update settings.");

  const limit = await rateLimitCheck(clientKey(request, "settings", user.id), {
    limit: 30,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds, "Too many updates. Try again later.");

  const parsed = updateSettingsSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;
  const username = data.username === "" ? null : data.username;

  if (username) {
    const taken = await db.user.findFirst({
      where: { username, id: { not: user.id } },
      select: { id: true },
    });
    if (taken) {
      return jsonError(409, "username_taken", "That username is already taken.");
    }
  }

  await db.$transaction([
    db.user.update({
      where: { id: user.id },
      data: { name: data.name, username },
    }),
    db.profile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        bio: data.bio || null,
        location: data.location || null,
        website: data.website || null,
        newsletterEnabled: data.newsletterEnabled,
      },
      update: {
        bio: data.bio || null,
        location: data.location || null,
        website: data.website || null,
        newsletterEnabled: data.newsletterEnabled,
      },
    }),
    db.userSettings.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        emailNotifications: data.emailNotifications,
        digestFrequency: data.digestFrequency,
        theme: data.theme,
        defaultLicense: data.defaultLicense,
        profileDiscoverable: data.profileDiscoverable,
      },
      update: {
        emailNotifications: data.emailNotifications,
        digestFrequency: data.digestFrequency,
        theme: data.theme,
        defaultLicense: data.defaultLicense,
        profileDiscoverable: data.profileDiscoverable,
      },
    }),
  ]);

  const settings = await getDbSettings(user.id);
  invalidatePublicContent();
  return NextResponse.json({ settings });
}
