import type { Metadata } from "next";
import { signIn } from "@/lib/auth";
import { isEmailAuthConfigured, isGoogleAuthConfigured } from "@/lib/env";
import { safeCallbackPath } from "@/lib/security";
import GuestButton from "@/components/GuestButton";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const anyProvider = isGoogleAuthConfigured || isEmailAuthConfigured;
  // Only same-origin paths survive; anything else lands on /home.
  const redirectTo = safeCallbackPath((await searchParams).callbackUrl);
  return (
    <div className="signin-card">
      <h1>Welcome back.</h1>
      {!anyProvider ? (
        <p className="muted" style={{ lineHeight: 1.6 }}>
          Sign-in is not configured in this environment yet. Add the
          <code> AUTH_* </code> variables from <code>.env.example</code> to
          enable Google and email sign-in. You can keep exploring the sample
          account preview in the meantime.
        </p>
      ) : null}

      {isGoogleAuthConfigured ? (
        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo });
          }}
        >
          <button type="submit" className="btn btn-outline">Sign in with Google</button>
        </form>
      ) : null}

      {isEmailAuthConfigured ? (
        <form
          action={async (formData: FormData) => {
            "use server";
            await signIn("resend", {
              email: String(formData.get("email") ?? ""),
              redirectTo,
            });
          }}
        >
          <label className="sr-only" htmlFor="signin-email">Email</label>
          <input id="signin-email" name="email" type="email" required autoComplete="email" inputMode="email" placeholder="you@example.com" />
          <button type="submit" className="btn btn-green">Email me a sign-in link</button>
        </form>
      ) : null}

      <GuestButton redirectTo={redirectTo} className="btn btn-green" />
      <p className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>
        No account needed — guest mode opens the whole platform: reading,
        writing, library, notifications, and settings.
      </p>

      <p className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>
        By signing in you agree to Inkwell’s Terms and Privacy Policy
        (drafts pending legal review).
      </p>
    </div>
  );
}
