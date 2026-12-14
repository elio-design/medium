import { z } from "zod";
import { resolveAppUrl } from "./app-url";

/**
 * Environment is validated leniently so `next build` and the demo UI work
 * with no secrets configured. Features that need a service check for their
 * own variables and fail closed (503) when they are missing.
 */
const envSchema = z.object({
  DATABASE_URL: z.string().url().optional(),
  AUTH_SECRET: z.string().min(1).optional(),
  AUTH_GOOGLE_ID: z.string().min(1).optional(),
  AUTH_GOOGLE_SECRET: z.string().min(1).optional(),
  AUTH_RESEND_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(1).optional(),
  NEXT_PUBLIC_APP_URL: z.string().url().default(resolveAppUrl()),
  // Optional shared rate-limit store (Upstash Redis REST). When unset,
  // limits are per-instance in-memory.
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
});

function emptyToUndefined(value: string | undefined) {
  return value && value.trim() !== "" ? value : undefined;
}

export const env = envSchema.parse({
  DATABASE_URL: emptyToUndefined(process.env.DATABASE_URL),
  AUTH_SECRET: emptyToUndefined(process.env.AUTH_SECRET),
  AUTH_GOOGLE_ID: emptyToUndefined(process.env.AUTH_GOOGLE_ID),
  AUTH_GOOGLE_SECRET: emptyToUndefined(process.env.AUTH_GOOGLE_SECRET),
  AUTH_RESEND_KEY: emptyToUndefined(process.env.AUTH_RESEND_KEY),
  EMAIL_FROM: emptyToUndefined(process.env.EMAIL_FROM),
  NEXT_PUBLIC_APP_URL: emptyToUndefined(process.env.NEXT_PUBLIC_APP_URL),
  UPSTASH_REDIS_REST_URL: emptyToUndefined(process.env.UPSTASH_REDIS_REST_URL),
  UPSTASH_REDIS_REST_TOKEN: emptyToUndefined(process.env.UPSTASH_REDIS_REST_TOKEN),
});

export const isDatabaseConfigured = Boolean(env.DATABASE_URL);
export const isGoogleAuthConfigured = Boolean(
  env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET && env.AUTH_SECRET,
);
export const isEmailAuthConfigured = Boolean(
  env.AUTH_RESEND_KEY && env.AUTH_SECRET,
);
