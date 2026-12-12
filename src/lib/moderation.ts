import type { PrismaClient } from "@prisma/client";
import { getDb } from "./db";

/**
 * Moderation queue + actions (admin only).
 *
 * Authorization model: the caller must be a signed-in user whose database
 * row has role ADMIN (see getCurrentUser — role is re-read from the DB,
 * never trusted from the session). Routes/pages enforce that before
 * calling anything here; this module assumes an authorized admin actor.
 *
 * Actions are idempotent: repeating resolve/dismiss/hide/suspend on an
 * already-handled report succeeds without duplicating audit rows.
 * Content removal uses existing soft-delete fields (Post.deletedAt +
 * status ARCHIVED, Comment.deletedAt); author suspension soft-deletes
 * the user (User.deletedAt) and revokes their sessions. Nothing is
 * hard-deleted, so actions are recoverable by an operator.
 */

export {
  allowedModerationActions,
  isAdminRole,
  nextReportStatus,
  type ModerationAction,
  type ReportStatus,
  type ReportTargetType,
} from "./moderation-shared";
import {
  allowedModerationActions,
  nextReportStatus,
  type ModerationAction,
  type ReportStatus,
  type ReportTargetType,
} from "./moderation-shared";

export type ModerationReportItem = {
  id: string;
  status: ReportStatus;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  details: string | null;
  createdAt: string;
  reporter: { name: string; username: string | null };
  /** Human summary of the reported thing. */
  targetTitle: string;
  targetExcerpt: string;
  targetHref: string | null;
  targetAuthor: { name: string; username: string | null } | null;
  /** True when the content is already hidden / author already suspended. */
  targetRemoved: boolean;
};

export type ModerationQueue = {
  items: ModerationReportItem[];
  counts: Record<ReportStatus, number>;
};

function excerptOf(text: string | null | undefined, max = 280): string {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

/**
 * The report queue, newest first within the requested filter. Open
 * reports are the default view. Returns null when no DB is configured.
 * Callers MUST have verified the viewer is an admin first.
 */
export async function getModerationQueue(filters: {
  status: ReportStatus | "ALL";
  type: ReportTargetType | "ALL";
}): Promise<ModerationQueue | null> {
  const db = getDb();
  if (!db) return null;

  const [rows, grouped] = await Promise.all([
    db.report.findMany({
      where: {
        ...(filters.status !== "ALL" ? { status: filters.status } : {}),
        ...(filters.type !== "ALL" ? { targetType: filters.type } : {}),
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 100,
      include: { reporter: { select: { name: true, username: true } } },
    }),
    db.report.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const counts: Record<ReportStatus, number> = {
    OPEN: 0,
    REVIEWING: 0,
    RESOLVED: 0,
    DISMISSED: 0,
  };
  for (const row of grouped) counts[row.status] = row._count._all;

  const idsByType = (type: ReportTargetType) =>
    rows.filter((r) => r.targetType === type).map((r) => r.targetId);

  const [posts, comments, users, publications] = await Promise.all([
    db.post.findMany({
      where: { id: { in: idsByType("POST") } },
      select: {
        id: true, slug: true, title: true, subtitle: true, status: true,
        deletedAt: true,
        author: { select: { name: true, username: true, deletedAt: true } },
      },
    }),
    db.comment.findMany({
      where: { id: { in: idsByType("COMMENT") } },
      select: {
        id: true, content: true, deletedAt: true,
        post: { select: { slug: true, title: true } },
        author: { select: { name: true, username: true, deletedAt: true } },
      },
    }),
    db.user.findMany({
      where: { id: { in: idsByType("USER") } },
      select: {
        id: true, name: true, username: true, deletedAt: true,
        profile: { select: { bio: true } },
      },
    }),
    db.publication.findMany({
      where: { id: { in: idsByType("PUBLICATION") } },
      select: {
        id: true, slug: true, name: true, description: true,
        owner: { select: { name: true, username: true, deletedAt: true } },
      },
    }),
  ]);

  const postById = new Map(posts.map((p) => [p.id, p]));
  const commentById = new Map(comments.map((c) => [c.id, c]));
  const userById = new Map(users.map((u) => [u.id, u]));
  const publicationById = new Map(publications.map((p) => [p.id, p]));

  const items: ModerationReportItem[] = rows.map((row) => {
    const base = {
      id: row.id,
      status: row.status as ReportStatus,
      targetType: row.targetType as ReportTargetType,
      targetId: row.targetId,
      reason: row.reason,
      details: row.details,
      createdAt: row.createdAt.toISOString(),
      reporter: {
        name: row.reporter.name ?? row.reporter.username ?? "Unknown",
        username: row.reporter.username,
      },
    };
    if (row.targetType === "POST") {
      const post = postById.get(row.targetId);
      return {
        ...base,
        targetTitle: post ? `Story: ${post.title}` : "Story (deleted)",
        targetExcerpt: excerptOf(post?.subtitle),
        targetHref: post ? `/article/${post.slug}` : null,
        targetAuthor: post
          ? { name: post.author.name ?? post.author.username ?? "Unknown", username: post.author.username }
          : null,
        targetRemoved: !post || post.deletedAt !== null || post.status !== "PUBLISHED",
      };
    }
    if (row.targetType === "COMMENT") {
      const comment = commentById.get(row.targetId);
      return {
        ...base,
        targetTitle: comment
          ? `Response on “${comment.post.title}”`
          : "Response (deleted)",
        targetExcerpt: excerptOf(comment?.content),
        targetHref: comment ? `/article/${comment.post.slug}` : null,
        targetAuthor: comment
          ? { name: comment.author.name ?? comment.author.username ?? "Unknown", username: comment.author.username }
          : null,
        targetRemoved: !comment || comment.deletedAt !== null,
      };
    }
    if (row.targetType === "USER") {
      const user = userById.get(row.targetId);
      return {
        ...base,
        targetTitle: user
          ? `Account: ${user.name ?? user.username ?? "Unknown"}`
          : "Account (deleted)",
        targetExcerpt: excerptOf(user?.profile?.bio),
        targetHref: user?.username ? `/author/${user.username}` : null,
        targetAuthor: user
          ? { name: user.name ?? user.username ?? "Unknown", username: user.username }
          : null,
        targetRemoved: !user || user.deletedAt !== null,
      };
    }
    const publication = publicationById.get(row.targetId);
    return {
      ...base,
      targetTitle: publication
        ? `Publication: ${publication.name}`
        : "Publication (deleted)",
      targetExcerpt: excerptOf(publication?.description),
      targetHref: publication ? `/publication/${publication.slug}` : null,
      targetAuthor: publication
        ? { name: publication.owner.name ?? publication.owner.username ?? "Unknown", username: publication.owner.username }
        : null,
      targetRemoved: !publication || publication.owner.deletedAt !== null,
    };
  });

  return { items, counts };
}

export type ModerationResult =
  | { ok: true; reportId: string; status: ReportStatus; changed: boolean }
  | { ok: false; status: number; code: string; message: string };

async function targetAuthorId(
  db: PrismaClient,
  targetType: ReportTargetType,
  targetId: string,
): Promise<{ authorId: string; authorRole: string; alreadySuspended: boolean } | null> {
  if (targetType === "USER") {
    const user = await db.user.findUnique({
      where: { id: targetId },
      select: { id: true, role: true, deletedAt: true },
    });
    return user
      ? { authorId: user.id, authorRole: user.role, alreadySuspended: user.deletedAt !== null }
      : null;
  }
  if (targetType === "POST") {
    const post = await db.post.findUnique({
      where: { id: targetId },
      select: { author: { select: { id: true, role: true, deletedAt: true } } },
    });
    return post
      ? { authorId: post.author.id, authorRole: post.author.role, alreadySuspended: post.author.deletedAt !== null }
      : null;
  }
  if (targetType === "COMMENT") {
    const comment = await db.comment.findUnique({
      where: { id: targetId },
      select: { author: { select: { id: true, role: true, deletedAt: true } } },
    });
    return comment
      ? { authorId: comment.author.id, authorRole: comment.author.role, alreadySuspended: comment.author.deletedAt !== null }
      : null;
  }
  const publication = await db.publication.findUnique({
    where: { id: targetId },
    select: { owner: { select: { id: true, role: true, deletedAt: true } } },
  });
  return publication
    ? { authorId: publication.owner.id, authorRole: publication.owner.role, alreadySuspended: publication.owner.deletedAt !== null }
    : null;
}

/**
 * Apply one moderation action as `actor` (already verified ADMIN).
 * Writes an AuditLog row whenever state actually changes.
 */
export async function performModerationAction(
  actor: { id: string },
  reportId: string,
  action: ModerationAction,
): Promise<ModerationResult> {
  const db = getDb();
  if (!db) {
    return { ok: false, status: 503, code: "database_not_configured", message: "Database is not configured." };
  }
  const report = await db.report.findUnique({ where: { id: reportId } });
  if (!report) {
    return { ok: false, status: 404, code: "not_found", message: "Report not found." };
  }
  const targetType = report.targetType as ReportTargetType;
  if (!allowedModerationActions(targetType).includes(action)) {
    return {
      ok: false,
      status: 422,
      code: "action_not_applicable",
      message: `Action ${action} does not apply to ${targetType} reports.`,
    };
  }

  const previousStatus = report.status as ReportStatus;
  const status = nextReportStatus(action, previousStatus);
  let changed = status !== previousStatus;

  // Resolve enforcement targets before the transaction so validation
  // failures (self-suspend, admin-suspend) write nothing.
  let suspendTarget: { authorId: string } | null = null;
  if (action === "suspend_author") {
    const target = await targetAuthorId(db, targetType, report.targetId);
    if (!target) {
      return { ok: false, status: 404, code: "not_found", message: "Reported account no longer exists." };
    }
    if (target.authorRole === "ADMIN") {
      return { ok: false, status: 403, code: "cannot_suspend_admin", message: "Admin accounts cannot be suspended from the moderation queue." };
    }
    if (target.authorId === actor.id) {
      return { ok: false, status: 422, code: "cannot_suspend_self", message: "You cannot suspend your own account." };
    }
    if (!target.alreadySuspended) {
      suspendTarget = { authorId: target.authorId };
      changed = true;
    }
  }

  let hideChanged = false;
  if (action === "hide_content" && targetType === "POST") {
    const post = await db.post.findUnique({
      where: { id: report.targetId },
      select: { deletedAt: true, status: true },
    });
    if (!post) {
      return { ok: false, status: 404, code: "not_found", message: "Reported story no longer exists." };
    }
    hideChanged = post.deletedAt === null;
  }
  if (action === "hide_content" && targetType === "COMMENT") {
    const comment = await db.comment.findUnique({
      where: { id: report.targetId },
      select: { deletedAt: true },
    });
    if (!comment) {
      return { ok: false, status: 404, code: "not_found", message: "Reported response no longer exists." };
    }
    hideChanged = comment.deletedAt === null;
  }
  if (hideChanged) changed = true;

  if (!changed) {
    // Idempotent repeat: report the current state, write nothing.
    return { ok: true, reportId: report.id, status: previousStatus, changed: false };
  }

  await db.$transaction(async (tx) => {
    if (status !== previousStatus) {
      await tx.report.update({ where: { id: report.id }, data: { status } });
    }
    if (action === "hide_content" && targetType === "POST" && hideChanged) {
      await tx.post.update({
        where: { id: report.targetId },
        data: { status: "ARCHIVED", deletedAt: new Date() },
      });
    }
    if (action === "hide_content" && targetType === "COMMENT" && hideChanged) {
      await tx.comment.update({
        where: { id: report.targetId },
        data: { deletedAt: new Date() },
      });
    }
    if (suspendTarget) {
      await tx.user.update({
        where: { id: suspendTarget.authorId },
        data: { deletedAt: new Date() },
      });
      await tx.session.deleteMany({ where: { userId: suspendTarget.authorId } });
    }
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: `moderation.${action}`,
        targetType,
        targetId: report.targetId,
        metadata: {
          reportId: report.id,
          previousStatus,
          status,
          ...(suspendTarget ? { suspendedUserId: suspendTarget.authorId } : {}),
        },
      },
    });
  });

  return { ok: true, reportId: report.id, status, changed: true };
}
