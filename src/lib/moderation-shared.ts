/**
 * Pure moderation helpers shared by server code, the admin UI, and tests.
 * Kept free of database imports so client components can use them.
 */

export type ModerationAction =
  | "reviewing"
  | "resolve"
  | "dismiss"
  | "hide_content"
  | "suspend_author";

export type ReportTargetType = "POST" | "COMMENT" | "USER" | "PUBLICATION";
export type ReportStatus = "OPEN" | "REVIEWING" | "RESOLVED" | "DISMISSED";

export function isAdminRole(role: string | null | undefined): boolean {
  return role === "ADMIN";
}

/** Which actions make sense for a report target type. */
export function allowedModerationActions(
  targetType: ReportTargetType,
): ModerationAction[] {
  const base: ModerationAction[] = ["reviewing", "resolve", "dismiss"];
  if (targetType === "POST" || targetType === "COMMENT") {
    return [...base, "hide_content", "suspend_author"];
  }
  // USER / PUBLICATION reports have no single piece of content to hide;
  // suspending the account (or publication owner) is the enforcement.
  return [...base, "suspend_author"];
}

/**
 * Report status after an action. Hide/suspend resolve the report;
 * reviewing only moves an OPEN report forward; terminal states stick.
 */
export function nextReportStatus(
  action: ModerationAction,
  current: ReportStatus,
): ReportStatus {
  switch (action) {
    case "reviewing":
      return current === "OPEN" ? "REVIEWING" : current;
    case "dismiss":
      return current === "RESOLVED" ? current : "DISMISSED";
    case "resolve":
    case "hide_content":
    case "suspend_author":
      return "RESOLVED";
  }
}

