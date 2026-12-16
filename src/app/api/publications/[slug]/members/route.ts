import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-guard";
import { databaseNotConfigured, jsonError, readJson, validationError } from "@/lib/api";
import { getDb } from "@/lib/db";
import { invalidatePublicContent } from "@/lib/db-content";
import { publicationRole } from "@/lib/publications";
import { publicationMemberSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in first.");
  const { slug } = await params;
  const access = await publicationRole(db, slug, user.id);
  if (!access) return jsonError(404, "not_found", "Publication not found.");
  if (access.role !== "OWNER" && access.role !== "EDITOR") return jsonError(403, "forbidden", "Only owners and editors can add members.");
  const parsed = publicationMemberSchema.safeParse(await readJson(request));
  if (!parsed.success) return validationError(parsed.error);
  const member = await db.user.findUnique({ where: { username: parsed.data.username.toLowerCase() }, select: { id: true, username: true, deletedAt: true } });
  if (!member || member.deletedAt) return jsonError(404, "not_found", "No writer with that username.");
  const row = await db.publicationMember.upsert({
    where: { publicationId_userId: { publicationId: access.publicationId, userId: member.id } },
    create: { publicationId: access.publicationId, userId: member.id, role: parsed.data.role },
    update: { role: parsed.data.role },
    select: { role: true },
  });
  invalidatePublicContent();
  return NextResponse.json({ member: { username: member.username, role: row.role } }, { status: 201 });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const db = getDb();
  if (!db) return databaseNotConfigured();
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "unauthorized", "Sign in first.");
  const { slug } = await params;
  const access = await publicationRole(db, slug, user.id);
  if (!access) return jsonError(404, "not_found", "Publication not found.");
  if (access.role !== "OWNER") return jsonError(403, "forbidden", "Only the owner can remove members.");
  const username = new URL(request.url).searchParams.get("username") ?? "";
  const member = await db.user.findUnique({ where: { username: username.toLowerCase() }, select: { id: true } });
  if (!member) return jsonError(404, "not_found", "No writer with that username.");
  if (member.id === user.id) return jsonError(422, "invalid", "The owner cannot be removed.");
  await db.publicationMember.deleteMany({ where: { publicationId: access.publicationId, userId: member.id } });
  invalidatePublicContent();
  return NextResponse.json({ ok: true });
}
