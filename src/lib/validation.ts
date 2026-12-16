import { z } from "zod";
import { isSafeHttpUrl } from "./security";
import { slugify } from "./utils";
import { THEME_IDS } from "./theme";

export const licenseSchema = z.enum([
  "all-rights-reserved",
  "cc-by",
  "cc-by-sa",
  "cc0",
]);

// A topic/tag must still have a slug after normalisation ("!!!" would
// otherwise create a topic with an empty slug).
const labelSchema = z
  .string()
  .trim()
  .min(1)
  .max(50)
  .refine((value) => slugify(value).length > 0, {
    message: "Must contain at least one letter or number.",
  });

const futureDatetime = z
  .string()
  .datetime()
  .refine((value) => new Date(value).getTime() > Date.now(), {
    message: "Scheduled time must be in the future.",
  });

export const createPostSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().trim().max(300).optional().default(""),
  contentText: z.string().trim().min(1).max(200_000),
  topics: z.array(labelSchema).max(5).default([]),
  tags: z.array(labelSchema).max(5).default([]),
  memberOnly: z.boolean().default(false),
  license: licenseSchema.default("all-rights-reserved"),
  publicationSlug: z.string().trim().max(80).optional(),
  publish: z.boolean().default(false),
  scheduledAt: futureDatetime.optional(),
});

// Explicitly optional with no defaults, so PATCH never resets omitted fields.
export const updatePostSchema = z.strictObject({
  title: z.string().trim().min(1).max(200).optional(),
  subtitle: z.string().trim().max(300).optional(),
  contentText: z.string().trim().min(1).max(200_000).optional(),
  topics: z.array(labelSchema).max(5).optional(),
  tags: z.array(labelSchema).max(5).optional(),
  memberOnly: z.boolean().optional(),
  license: licenseSchema.optional(),
  publicationSlug: z.string().trim().max(80).optional(),
  publish: z.boolean().optional(),
  scheduledAt: futureDatetime.optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "SCHEDULED", "ARCHIVED"]).optional(),
});

export const commentSchema = z.strictObject({
  content: z.string().trim().min(1).max(5_000),
  parentId: z.string().min(1).optional(),
});

export const clapSchema = z.strictObject({
  count: z.number().int().min(1).max(50).default(1),
});

export const followSchema = z.strictObject({
  targetType: z.enum(["user", "topic", "publication"]),
  targetId: z.string().trim().min(1).max(120),
});

export const reportSchema = z.strictObject({
  targetType: z.enum(["POST", "COMMENT", "USER", "PUBLICATION"]),
  targetId: z.string().trim().min(1).max(120),
  reason: z.string().trim().min(1).max(120),
  details: z.string().trim().max(2_000).optional(),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().max(120).default(""),
  type: z.enum(["stories", "people", "publications", "topics"]).default("stories"),
});

export const markNotificationsReadSchema = z
  .object({
    all: z.boolean().default(false),
    ids: z.array(z.string().trim().min(1).max(120)).max(100).default([]),
  })
  .refine((value) => value.all || value.ids.length > 0, {
    message: "Provide notification ids or set all to true.",
  });

export const updateSettingsSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .max(30)
    .refine((value) => value === "" || /^[a-z0-9][a-z0-9_-]{2,29}$/.test(value), {
      message:
        "Username must be 3-30 characters of lowercase letters, numbers, hyphens, or underscores.",
    }),
  bio: z.string().trim().max(500).default(""),
  location: z.string().trim().max(80).default(""),
  website: z
    .string()
    .trim()
    .max(200)
    .refine((value) => value === "" || isSafeHttpUrl(value), {
      message: "Website must be a valid http(s) URL without credentials.",
    })
    .default(""),
  newsletterEnabled: z.boolean().default(false),
  emailNotifications: z.boolean().default(true),
  digestFrequency: z.enum(["daily", "weekly", "never"]).default("weekly"),
  theme: z.enum(THEME_IDS).default("corporate"),
  defaultLicense: licenseSchema.default("all-rights-reserved"),
  profileDiscoverable: z.boolean().default(true),
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;

export const themeUpdateSchema = z.strictObject({
  theme: z.enum(THEME_IDS),
});

export const moderationActionSchema = z.strictObject({
  reportId: z.string().trim().min(1).max(120),
  action: z.enum([
    "reviewing",
    "resolve",
    "dismiss",
    "hide_content",
    "suspend_author",
  ]),
});

export const moderationQuerySchema = z.object({
  status: z.enum(["OPEN", "REVIEWING", "RESOLVED", "DISMISSED", "ALL"]).default("OPEN"),
  type: z.enum(["POST", "COMMENT", "USER", "PUBLICATION", "ALL"]).default("ALL"),
});

export type ModerationActionInput = z.infer<typeof moderationActionSchema>;

export const createPublicationSchema = z.strictObject({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).default(""),
  category: z.string().trim().max(50).default(""),
  isPremium: z.boolean().default(false),
  monthlyPriceCents: z.number().int().min(0).max(100_000).optional(),
  yearlyPriceCents: z.number().int().min(0).max(1_000_000).optional(),
});

export const updatePublicationSchema = createPublicationSchema.partial();

export const publicationMemberSchema = z.strictObject({
  username: z.string().trim().min(1).max(60),
  role: z.enum(["EDITOR", "WRITER"]).default("WRITER"),
});

export const submissionSchema = z.strictObject({
  postSlug: z.string().trim().min(1).max(200),
});

export const reviewSubmissionSchema = z.strictObject({
  action: z.enum(["approve", "reject"]),
  note: z.string().trim().max(1000).optional(),
});

export const subscriptionSchema = z.strictObject({
  targetType: z.enum(["writer", "publication"]),
  targetId: z.string().trim().min(1).max(120),
  tier: z.enum(["free", "premium"]).default("premium"),
  interval: z.enum(["monthly", "yearly"]).default("monthly"),
});

export const commissionSchema = z.strictObject({
  commissionPercent: z.number().int().min(0).max(90),
});
