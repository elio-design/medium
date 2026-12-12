/**
 * Fixed-window rate limiter.
 *
 * Default store is in-memory (per instance). When
 * UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN are configured, the
 * async `rateLimitCheck` uses Upstash Redis over its REST API — no new
 * dependency, shared counters across instances — and falls back to the
 * in-memory store if Redis is unreachable (fail-open to local limiting,
 * never fail-open to unlimited).
 */
type Bucket = { count: number; resetAt: number };
export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

const buckets = new Map<string, Bucket>();

// Bound memory on long-lived instances: expired buckets are pruned once
// the map grows past this size (checked on write, no timer needed).
const MAX_BUCKETS = 10_000;

function pruneExpired(now: number) {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function rateLimit(
  key: string,
  { limit, windowMs }: { limit: number; windowMs: number },
): RateLimitResult {
  const now = Date.now();
  pruneExpired(now);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }
  if (bucket.count >= limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000),
    };
  }
  bucket.count += 1;
  return { ok: true, remaining: limit - bucket.count, retryAfterSeconds: 0 };
}

type FetchFn = typeof fetch;

/**
 * Async limiter used by API routes. Uses Redis when configured via
 * UPSTASH_REDIS_REST_URL/TOKEN (operator-configured endpoint, never
 * user input), otherwise the in-memory store.
 */
export async function rateLimitCheck(
  key: string,
  options: { limit: number; windowMs: number },
  fetchFn: FetchFn = fetch,
): Promise<RateLimitResult> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return rateLimit(key, options);

  try {
    const redisKey = `ratelimit:${key}`;
    const response = await fetchFn(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", redisKey],
        ["PEXPIRE", redisKey, String(options.windowMs), "NX"],
        ["PTTL", redisKey],
      ]),
      signal: AbortSignal.timeout(2_000),
    });
    if (!response.ok) throw new Error(`Redis REST ${response.status}`);
    const results = (await response.json()) as Array<{ result?: unknown }>;
    const count = Number(results[0]?.result);
    const ttlMs = Number(results[2]?.result);
    if (!Number.isFinite(count)) throw new Error("Unexpected Redis reply");
    if (count > options.limit) {
      return {
        ok: false,
        remaining: 0,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((Number.isFinite(ttlMs) && ttlMs > 0 ? ttlMs : options.windowMs) / 1000),
        ),
      };
    }
    return {
      ok: true,
      remaining: Math.max(0, options.limit - count),
      retryAfterSeconds: 0,
    };
  } catch {
    // Redis down/misconfigured: keep limiting locally rather than
    // failing requests or dropping limits entirely.
    return rateLimit(key, options);
  }
}

/**
 * Rate-limit identity. Authenticated writes key on the user id (cannot
 * be spoofed). For anonymous traffic the client IP is only read from
 * proxy headers when TRUST_PROXY_HEADERS=true — set that only behind a
 * proxy that overwrites X-Forwarded-For (Vercel, Cloudflare, nginx with
 * real_ip), otherwise clients can spoof it to evade limits or frame
 * other IPs.
 */
export function clientKey(request: Request, scope: string, userId?: string) {
  if (userId) return `${scope}:${userId}`;
  let ip = "unknown";
  if (process.env.TRUST_PROXY_HEADERS === "true") {
    const forwarded = request.headers.get("x-forwarded-for");
    ip =
      forwarded?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip")?.trim() ||
      "unknown";
  }
  return `${scope}:${ip}`;
}
