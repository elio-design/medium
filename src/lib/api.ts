import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function jsonError(
  status: number,
  code: string,
  message: string,
  headers?: Record<string, string>,
) {
  return NextResponse.json({ error: { code, message } }, { status, headers });
}

/** 429 with a Retry-After header so clients can back off politely. */
export function rateLimited(retryAfterSeconds: number, message: string) {
  return jsonError(429, "rate_limited", message, {
    "Retry-After": String(Math.max(1, retryAfterSeconds)),
  });
}

export function validationError(error: ZodError) {
  return NextResponse.json(
    {
      error: {
        code: "validation_error",
        message: "Request body failed validation.",
        issues: error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
    },
    { status: 422 },
  );
}

export function databaseNotConfigured() {
  return jsonError(
    503,
    "database_not_configured",
    "DATABASE_URL is not configured. See README for local setup.",
  );
}

/**
 * Largest accepted JSON body. The biggest legitimate payload is a post
 * (200k characters of content plus metadata); 1 MiB leaves headroom
 * while bounding memory use from oversized/malformed bodies.
 */
export const MAX_JSON_BODY_BYTES = 1_048_576;

export async function readJson(request: Request): Promise<unknown> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_JSON_BODY_BYTES) return null;
  try {
    const text = await request.text();
    if (text.length > MAX_JSON_BODY_BYTES) return null;
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}
