import NextAuth, { type NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import Resend from "next-auth/providers/resend";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { getDb } from "./db";
import { env, isEmailAuthConfigured, isGoogleAuthConfigured } from "./env";
import { safeCallbackPath } from "./security";

/**
 * Auth.js scaffolding: Google OAuth + email magic links (Resend).
 * Providers only load when their env vars are present, so the app builds
 * and runs as a demo with no credentials. No real secrets live in the repo.
 *
 * Before launch: create the Google OAuth client and Resend account,
 * set AUTH_* env vars, and verify the sending domain (SPF/DKIM/DMARC).
 */
const providers: NextAuthConfig["providers"] = [];

if (isGoogleAuthConfigured) {
  providers.push(
    Google({ clientId: env.AUTH_GOOGLE_ID, clientSecret: env.AUTH_GOOGLE_SECRET }),
  );
}

if (isEmailAuthConfigured) {
  providers.push(
    Resend({
      apiKey: env.AUTH_RESEND_KEY,
      from: env.EMAIL_FROM ?? "Inkwell <no-reply@example.com>",
    }),
  );
}

const db = getDb();

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Adapter is only attached when a database is configured; database
  // sessions require it. Without it, auth() resolves to no session.
  ...(db ? { adapter: PrismaAdapter(db) } : {}),
  providers,
  secret: env.AUTH_SECRET,
  // Only trust the Host header behind a proxy that sets it reliably
  // (AUTH_TRUST_HOST=true). Left undefined otherwise so Auth.js keeps
  // its own host detection (localhost / known platforms); forcing
  // false breaks session resolution on a plain `next start`.
  ...(process.env.AUTH_TRUST_HOST === "true" ? { trustHost: true } : {}),
  session: { strategy: db ? "database" : "jwt" },
  pages: { signIn: "/signin" },
  callbacks: {
    // Open-redirect guard: post-auth redirects stay on this origin.
    redirect({ url, baseUrl }) {
      if (url.startsWith("/")) return `${baseUrl}${safeCallbackPath(url)}`;
      try {
        if (new URL(url).origin === baseUrl) return url;
      } catch {
        /* fall through to base */
      }
      return baseUrl;
    },
    session({ session, user, token }) {
      if (session.user) {
        session.user.id = user?.id ?? token?.sub ?? "";
      }
      return session;
    },
  },
});
