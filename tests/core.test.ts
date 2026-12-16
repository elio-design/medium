import assert from "node:assert/strict";
import { test } from "node:test";
import { excerpt, formatCount, initials, readingMinutes, slugify } from "../src/lib/utils";
import { spamCheck } from "../src/lib/spam";
import { rateLimit } from "../src/lib/rate-limit";
import {
  clapSchema,
  createPostSchema,
  followSchema,
  markNotificationsReadSchema,
  updatePostSchema,
  updateSettingsSchema,
  createPublicationSchema,
  subscriptionSchema,
  reviewSubmissionSchema,
  commissionSchema,
} from "../src/lib/validation";
import { samplePublications } from "../src/lib/sample-data";
import { mapAuthor, mapPost, safeDbRead } from "../src/lib/db-content";
import { resolveAppUrl } from "../src/lib/app-url";

test("slugify normalizes titles", () => {
  assert.equal(slugify("Hello, World!  Again"), "hello-world-again");
  assert.equal(slugify("  --Trim--  "), "trim");
  assert.equal(slugify("Café Über"), "cafe-uber");
});

test("readingMinutes and excerpt", () => {
  assert.equal(readingMinutes("one two three"), 1);
  assert.equal(readingMinutes(Array(600).fill("word").join(" ")), 3);
  assert.equal(excerpt("  a   b  "), "a b");
  assert.ok(excerpt("x".repeat(300)).endsWith("…"));
});

test("formatCount and initials", () => {
  assert.equal(formatCount(999), "999");
  assert.equal(formatCount(1500), "1.5K");
  assert.equal(formatCount(2_000_000), "2.0M");
  assert.equal(initials("Maya Chen"), "MC");
});

test("spamCheck rejects link floods, repetition, shouting", () => {
  assert.equal(spamCheck("A thoughtful essay about gardens.").ok, true);
  assert.equal(spamCheck(Array(6).fill("https://example.com").join(" ")).ok, false);
  assert.equal(spamCheck("a".repeat(30)).ok, false);
  assert.equal(spamCheck("THIS IS ALL SHOUTING ".repeat(6)).ok, false);
});

test("rateLimit enforces window and reports retry", () => {
  const key = `test:${Math.random()}`;
  assert.equal(rateLimit(key, { limit: 2, windowMs: 60_000 }).ok, true);
  assert.equal(rateLimit(key, { limit: 2, windowMs: 60_000 }).ok, true);
  const blocked = rateLimit(key, { limit: 2, windowMs: 60_000 });
  assert.equal(blocked.ok, false);
  assert.ok(blocked.retryAfterSeconds > 0);
});

test("post schemas validate and PATCH stays partial", () => {
  assert.equal(createPostSchema.safeParse({ title: "", contentText: "x" }).success, false);
  assert.equal(
    createPostSchema.safeParse({ title: "T", contentText: "Body" }).success,
    true,
  );
  const patch = updatePostSchema.parse({ subtitle: "New" });
  assert.deepEqual(patch, { subtitle: "New" });
  assert.equal(clapSchema.safeParse({ count: 999 }).success, false);
  assert.equal(followSchema.safeParse({ targetType: "nope", targetId: "x" }).success, false);
});

test("settings and notifications schemas", () => {
  const base = { name: "Boss", username: "boss-1" };
  assert.equal(updateSettingsSchema.safeParse(base).success, true);
  assert.equal(
    updateSettingsSchema.safeParse({ ...base, username: "Bad Name!" }).success,
    false,
  );
  assert.equal(
    updateSettingsSchema.safeParse({ ...base, website: "not a url" }).success,
    false,
  );
  assert.equal(markNotificationsReadSchema.safeParse({}).success, false);
  assert.equal(markNotificationsReadSchema.safeParse({ all: true }).success, true);
});

test("mapPost works without body for card queries", () => {
  const author = { username: "maya", name: "Maya", isSample: false, profile: { bio: "Hi" }, _count: { followers: 3 } };
  assert.equal(mapAuthor(author).followers, 3);
  const card = mapPost({
    slug: "hello",
    title: "Hello",
    subtitle: null,
    memberOnly: false,
    isSample: false,
    publishedAt: new Date("2026-12-12T00:00:00Z"),
    readingMinutes: 4,
    author,
    publication: null,
    topics: [{ topic: { name: "Tech" } }],
    tags: [],
    claps: [{ count: 3 }, { count: 2 }],
    _count: { comments: 1 },
  });
  assert.equal(card.claps, 5);
  assert.deepEqual(card.body, []);
  const detail = mapPost({
    slug: "hello",
    title: "Hello",
    subtitle: null,
    contentText: "One.\n\nTwo.",
    memberOnly: false,
    isSample: false,
    publishedAt: null,
    readingMinutes: 1,
    author,
    publication: null,
    topics: [],
    tags: [],
    claps: [],
    _count: { comments: 0 },
  });
  assert.deepEqual(detail.body, ["One.", "Two."]);
});

import {
  DEFAULT_THEME,
  isThemeId,
  nextThemePreference,
  parseThemePreference,
  THEME_IDS,
  THEME_LIST,
  themeColorScheme,
  themeLabel,
} from "../src/lib/theme";
import {
  allowedModerationActions,
  isAdminRole,
  nextReportStatus,
} from "../src/lib/moderation-shared";
import { moderationActionSchema, themeUpdateSchema } from "../src/lib/validation";

test("five-theme parsing, legacy mapping, and default", () => {
  assert.deepEqual([...THEME_IDS], [
    "corporate",
    "business",
    "nord",
    "dracula",
    "synthwave",
  ]);
  assert.equal(DEFAULT_THEME, "corporate");
  for (const id of THEME_IDS) {
    assert.equal(parseThemePreference(id), id);
    assert.equal(isThemeId(id), true);
    assert.equal(themeUpdateSchema.safeParse({ theme: id }).success, true);
  }
  // Legacy System/Light/Dark values map on read.
  assert.equal(parseThemePreference("light"), "corporate");
  assert.equal(parseThemePreference("dark"), "business");
  assert.equal(parseThemePreference("system"), "corporate");
  // Unknown/missing fall back to the Corporate default.
  assert.equal(parseThemePreference("bogus"), "corporate");
  assert.equal(parseThemePreference(null), "corporate");
  assert.equal(parseThemePreference(undefined), "corporate");
  assert.equal(isThemeId("dark"), false);
  // New writes only accept the five ids (legacy values rejected).
  assert.equal(themeUpdateSchema.safeParse({ theme: "dark" }).success, false);
  assert.equal(themeUpdateSchema.safeParse({ theme: "sepia" }).success, false);
  // Settings schema defaults to Corporate.
  const settings = updateSettingsSchema.parse({ name: "Boss", username: "boss-1" });
  assert.equal(settings.theme, "corporate");
  // Metadata: labels, colour schemes, preview swatches.
  assert.equal(themeLabel("synthwave"), "Synthwave");
  assert.equal(themeColorScheme("corporate"), "light");
  assert.equal(themeColorScheme("nord"), "light");
  assert.equal(themeColorScheme("business"), "dark");
  assert.equal(themeColorScheme("dracula"), "dark");
  assert.equal(themeColorScheme("synthwave"), "dark");
  assert.equal(THEME_LIST.length, 5);
  for (const meta of THEME_LIST) assert.equal(meta.swatches.length, 4);
  // Cycling visits every theme and wraps.
  assert.equal(nextThemePreference("corporate"), "business");
  assert.equal(nextThemePreference("synthwave"), "corporate");
});

test("moderation authorization helpers and action rules", () => {
  assert.equal(isAdminRole("ADMIN"), true);
  assert.equal(isAdminRole("EDITOR"), false);
  assert.equal(isAdminRole("USER"), false);
  assert.equal(isAdminRole(null), false);
  assert.deepEqual(allowedModerationActions("POST"), [
    "reviewing",
    "resolve",
    "dismiss",
    "hide_content",
    "suspend_author",
  ]);
  assert.ok(!allowedModerationActions("USER").includes("hide_content"));
  assert.ok(allowedModerationActions("PUBLICATION").includes("suspend_author"));
  assert.equal(nextReportStatus("reviewing", "OPEN"), "REVIEWING");
  assert.equal(nextReportStatus("reviewing", "RESOLVED"), "RESOLVED");
  assert.equal(nextReportStatus("dismiss", "OPEN"), "DISMISSED");
  assert.equal(nextReportStatus("dismiss", "RESOLVED"), "RESOLVED");
  assert.equal(nextReportStatus("hide_content", "OPEN"), "RESOLVED");
  assert.equal(nextReportStatus("suspend_author", "REVIEWING"), "RESOLVED");
  assert.equal(
    moderationActionSchema.safeParse({ reportId: "r1", action: "hide_content" }).success,
    true,
  );
  assert.equal(
    moderationActionSchema.safeParse({ reportId: "r1", action: "delete_everything" }).success,
    false,
  );
  assert.equal(
    moderationActionSchema.safeParse({ reportId: "", action: "resolve" }).success,
    false,
  );
});

import {
  clampLimit,
  isCrossSiteRequest,
  isSafeHttpUrl,
  safeCallbackPath,
} from "../src/lib/security";
import { clientKey, rateLimitCheck } from "../src/lib/rate-limit";
import { reportSchema } from "../src/lib/validation";

test("isSafeHttpUrl accepts http(s) and rejects dangerous schemes", () => {
  assert.equal(isSafeHttpUrl("https://example.com/path?q=1"), true);
  assert.equal(isSafeHttpUrl("http://example.com"), true);
  assert.equal(isSafeHttpUrl("javascript:alert(1)"), false);
  assert.equal(isSafeHttpUrl("JaVaScRiPt:alert(1)"), false);
  assert.equal(isSafeHttpUrl("data:text/html,<script>1</script>"), false);
  assert.equal(isSafeHttpUrl("//example.com"), false);
  assert.equal(isSafeHttpUrl("https://user:pass@example.com"), false);
  assert.equal(isSafeHttpUrl("https://exa mple.com"), false);
  assert.equal(isSafeHttpUrl("java\tscript:alert(1)"), false);
  assert.equal(isSafeHttpUrl(""), false);
});

test("safeCallbackPath blocks open redirects", () => {
  assert.equal(safeCallbackPath("/library"), "/library");
  assert.equal(safeCallbackPath("/home?tab=following"), "/home?tab=following");
  assert.equal(safeCallbackPath("//evil.com"), "/home");
  assert.equal(safeCallbackPath("https://evil.com"), "/home");
  assert.equal(safeCallbackPath("/\\evil.com"), "/home");
  assert.equal(safeCallbackPath("javascript:alert(1)"), "/home");
  assert.equal(safeCallbackPath(null), "/home");
  assert.equal(safeCallbackPath(undefined, "/signin"), "/signin");
});

test("isCrossSiteRequest detects CSRF signals", () => {
  const same = new Request("https://inkwell.example/api/posts", {
    method: "POST",
    headers: { origin: "https://inkwell.example", "sec-fetch-site": "same-origin" },
  });
  assert.equal(isCrossSiteRequest(same), false);
  const crossOrigin = new Request("https://inkwell.example/api/posts", {
    method: "POST",
    headers: { origin: "https://evil.example" },
  });
  assert.equal(isCrossSiteRequest(crossOrigin), true);
  const crossSite = new Request("https://inkwell.example/api/posts", {
    method: "POST",
    headers: { "sec-fetch-site": "cross-site" },
  });
  assert.equal(isCrossSiteRequest(crossSite), true);
  const noHeaders = new Request("https://inkwell.example/api/posts", {
    method: "POST",
  });
  assert.equal(isCrossSiteRequest(noHeaders), false);
  const badOrigin = new Request("https://inkwell.example/api/posts", {
    method: "POST",
    headers: { origin: "not a url" },
  });
  assert.equal(isCrossSiteRequest(badOrigin), true);
});

test("clampLimit bounds page sizes", () => {
  assert.equal(clampLimit(null), 20);
  assert.equal(clampLimit("10"), 10);
  assert.equal(clampLimit("9999"), 50);
  assert.equal(clampLimit("-5"), 20);
  assert.equal(clampLimit("abc"), 20);
  assert.equal(clampLimit("0"), 20);
});

test("clientKey ignores spoofable proxy headers unless trusted", () => {
  const req = new Request("https://inkwell.example/api/search", {
    headers: { "x-forwarded-for": "1.2.3.4" },
  });
  delete process.env.TRUST_PROXY_HEADERS;
  assert.equal(clientKey(req, "search"), "search:unknown");
  process.env.TRUST_PROXY_HEADERS = "true";
  try {
    assert.equal(clientKey(req, "search"), "search:1.2.3.4");
  } finally {
    delete process.env.TRUST_PROXY_HEADERS;
  }
  assert.equal(clientKey(req, "search", "user-1"), "search:user-1");
});

test("rateLimitCheck uses Redis REST when configured, falls back on error", async () => {
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.example";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
  try {
    const okFetch = async () =>
      new Response(
        JSON.stringify([{ result: 1 }, { result: 1 }, { result: 59000 }]),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    const allowed = await rateLimitCheck(
      `redis-test:${Math.random()}`,
      { limit: 2, windowMs: 60_000 },
      okFetch as typeof fetch,
    );
    assert.equal(allowed.ok, true);
    assert.equal(allowed.remaining, 1);

    const overFetch = async () =>
      new Response(
        JSON.stringify([{ result: 3 }, { result: 0 }, { result: 30000 }]),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    const blocked = await rateLimitCheck(
      `redis-test:${Math.random()}`,
      { limit: 2, windowMs: 60_000 },
      overFetch as typeof fetch,
    );
    assert.equal(blocked.ok, false);
    assert.equal(blocked.retryAfterSeconds, 30);

    const downFetch = async () => {
      throw new Error("network down");
    };
    const fallback = await rateLimitCheck(
      `redis-test:${Math.random()}`,
      { limit: 2, windowMs: 60_000 },
      downFetch as unknown as typeof fetch,
    );
    assert.equal(fallback.ok, true); // in-memory fallback still limits
  } finally {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  }
});

test("write schemas reject unknown keys and unsafe values", () => {
  // Mass-assignment guard: role/authorId cannot be smuggled in.
  assert.equal(
    createPostSchema.safeParse({
      title: "T",
      contentText: "Body",
      authorId: "someone-else",
      role: "ADMIN",
    }).success,
    false,
  );
  assert.equal(
    updatePostSchema.safeParse({ subtitle: "x", deletedAt: null }).success,
    false,
  );
  assert.equal(
    createPostSchema.safeParse({ title: "T", contentText: "B", license: "gpl" })
      .success,
    false,
  );
  assert.equal(
    createPostSchema.safeParse({ title: "T", contentText: "B", topics: ["!!!"] })
      .success,
    false,
  );
  assert.equal(
    createPostSchema.safeParse({
      title: "T",
      contentText: "B",
      scheduledAt: new Date(Date.now() - 60_000).toISOString(),
    }).success,
    false,
  );
  const base = { name: "Boss", username: "boss-1" };
  assert.equal(
    updateSettingsSchema.safeParse({ ...base, website: "javascript:alert(1)" })
      .success,
    false,
  );
  assert.equal(
    updateSettingsSchema.safeParse({ ...base, website: "https://example.com" })
      .success,
    true,
  );
  assert.equal(
    updateSettingsSchema.safeParse({ ...base, role: "ADMIN" }).success,
    false,
  );
  assert.equal(
    reportSchema.safeParse({ targetType: "POST", targetId: "x", reason: "spam" })
      .success,
    true,
  );
});

import { excerptForPost, previewText } from "../src/lib/utils";

test("member-only excerpts never leak past the preview", () => {
  const body = "One.\n\nTwo.\n\nSECRET TAIL";
  assert.equal(previewText(body), "One.\n\nTwo.");
  assert.ok(!excerptForPost(body, true).includes("SECRET"));
  assert.ok(excerptForPost(body, false).includes("SECRET"));
});

test("resolveAppUrl prefers explicit URL, then Vercel, then localhost", () => {
  assert.equal(resolveAppUrl({}), "http://localhost:3000");
  assert.equal(
    resolveAppUrl({ VERCEL_PROJECT_PRODUCTION_URL: "inkwell.vercel.app" }),
    "https://inkwell.vercel.app",
  );
  assert.equal(
    resolveAppUrl({
      VERCEL_URL: "inkwell-abc123.vercel.app",
      VERCEL_PROJECT_PRODUCTION_URL: "inkwell.vercel.app",
    }),
    "https://inkwell.vercel.app",
  );
  assert.equal(
    resolveAppUrl({
      NEXT_PUBLIC_APP_URL: "https://inkwell.example.com/",
      VERCEL_PROJECT_PRODUCTION_URL: "inkwell.vercel.app",
    }),
    "https://inkwell.example.com",
  );
  // Empty/malformed values (e.g. a blank Vercel env entry) never crash.
  assert.equal(
    resolveAppUrl({ NEXT_PUBLIC_APP_URL: "", VERCEL_URL: "inkwell.vercel.app" }),
    "https://inkwell.vercel.app",
  );
  assert.equal(resolveAppUrl({ NEXT_PUBLIC_APP_URL: "not a url" }), "http://localhost:3000");
});

test("safeDbRead falls back to null on a database error", async () => {
  assert.equal(await safeDbRead(async () => 42), 42);
  assert.equal(await safeDbRead(async () => null), null);
  // Configured-but-unreachable DB (e.g. first deploy before migrations)
  // reads as "no database" so pages show labeled sample content, not a 500.
  assert.equal(
    await safeDbRead(async () => {
      throw new Error("Can't reach database server");
    }),
    null,
  );
});

import {
  guestSessionExpiry,
  isGuestEmail,
  newGuestIdentity,
  newSessionToken,
  sessionCookieName,
} from "../src/lib/guest";

test("guest identity uses reserved domain and unique usernames", () => {
  const a = newGuestIdentity();
  const b = newGuestIdentity();
  assert.ok(isGuestEmail(a.email));
  assert.notEqual(a.username, b.username);
  assert.equal(isGuestEmail("maya@example.com"), false);
  assert.equal(isGuestEmail(null), false);
  assert.equal(isGuestEmail("guest-x@guest.inkwell.invalid.evil.com"), false);
});

test("guest session token and cookie naming match Auth.js", () => {
  assert.equal(newSessionToken().length, 64);
  assert.notEqual(newSessionToken(), newSessionToken());
  assert.equal(sessionCookieName(false), "authjs.session-token");
  assert.equal(sessionCookieName(true), "__Secure-authjs.session-token");
  const expiry = guestSessionExpiry(new Date("2026-12-14T00:00:00Z"));
  assert.equal(expiry.toISOString(), "2027-01-13T00:00:00.000Z");
});

import { pooledDatabaseUrl } from "../src/lib/db";

test("pooledDatabaseUrl adds PgBouncer params only for pooler hosts", () => {
  const pooled = pooledDatabaseUrl(
    "postgresql://u:p@ep-x-pooler.us-east-1.aws.neon.tech/db?sslmode=require",
  );
  assert.ok(pooled.includes("pgbouncer=true"));
  assert.ok(pooled.includes("connection_limit=1"));
  const direct = "postgresql://u:p@ep-x.us-east-1.aws.neon.tech/db?sslmode=require";
  assert.equal(pooledDatabaseUrl(direct), direct);
  const preset =
    "postgresql://u:p@ep-x-pooler.us-east-1.aws.neon.tech/db?connection_limit=5";
  assert.ok(pooledDatabaseUrl(preset).includes("connection_limit=5"));
  assert.equal(pooledDatabaseUrl("not a url"), "not a url");
});

import { sampleAuthors, samplePosts } from "../src/lib/sample-data";
import pexelsLoader from "../src/lib/pexels-loader";

test("sample library: every story has a Pexels cover, credit, known author", () => {
  assert.ok(samplePosts.length >= 24);
  const slugs = new Set<string>();
  const usernames = new Set(sampleAuthors.map((a) => a.username));
  for (const post of samplePosts) {
    assert.ok(!slugs.has(post.slug), `duplicate slug ${post.slug}`);
    slugs.add(post.slug);
    assert.ok(usernames.has(post.authorUsername), post.slug);
    assert.match(
      post.coverImageUrl ?? "",
      /^https:\/\/images\.pexels\.com\/photos\/\d+\/pexels-photo-\d+\.jpeg$/,
      post.slug,
    );
    assert.ok(post.coverCredit?.includes("Pexels"), post.slug);
    assert.ok(post.body.length >= 4, post.slug);
  }
});

test("pexelsLoader appends CDN resize params, passes other hosts through", () => {
  const url = pexelsLoader({
    src: "https://images.pexels.com/photos/1/pexels-photo-1.jpeg",
    width: 320,
    quality: 75,
  });
  assert.ok(url.includes("auto=compress"));
  assert.ok(url.includes("w=320"));
  assert.equal(
    pexelsLoader({ src: "https://example.com/a.jpg", width: 320 }),
    "https://example.com/a.jpg",
  );
});

test("publication/subscription schemas reject smuggled fields", () => {
  assert.ok(createPublicationSchema.safeParse({ name: "Signal" }).success);
  assert.ok(!createPublicationSchema.safeParse({ name: "Signal", ownerId: "x" }).success);
  assert.ok(subscriptionSchema.safeParse({ targetType: "writer", targetId: "maya-chen" }).success);
  assert.ok(!subscriptionSchema.safeParse({ targetType: "writer", targetId: "maya-chen", priceCents: 1 }).success);
  assert.ok(reviewSubmissionSchema.safeParse({ action: "approve" }).success);
  assert.ok(!commissionSchema.safeParse({ commissionPercent: 95 }).success);
});

test("sample publications: covers, owners, premium pricing", () => {
  const usernames = new Set(sampleAuthors.map((a) => a.username));
  assert.ok(samplePublications.length >= 5);
  for (const pub of samplePublications) {
    assert.ok(pub.coverImageUrl.startsWith("https://images.pexels.com/"), pub.slug);
    assert.ok(usernames.has(pub.ownerUsername), pub.slug);
    if (pub.isPremium) assert.ok((pub.monthlyPriceCents ?? 0) > 0, pub.slug);
  }
});
