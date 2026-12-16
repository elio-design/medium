import type { Metadata, Viewport } from "next";
import { cache } from "react";
import { cookies } from "next/headers";
import "./globals.css";
import Header from "@/components/Header";
import GuestBanner from "@/components/GuestBanner";
import Footer from "@/components/Footer";
import BottomNav from "@/components/BottomNav";
import NavigationProgress from "@/components/NavigationProgress";
import HeaderScrollShadow from "@/components/HeaderScrollShadow";
import { appUrl } from "@/lib/app-url";
import { getCurrentUser } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getDbTheme } from "@/lib/db-content";
import {
  parseThemePreference,
  THEMES,
  THEME_COOKIE,
  type ThemePreference,
} from "@/lib/theme";

export const metadata: Metadata = {
  title: { default: "Inkwell", template: "%s · Inkwell" },
  description:
    "Inkwell is a place to read, write, and deepen your understanding of the topics that matter to you.",
  metadataBase: new URL(appUrl),
  openGraph: {
    title: "Inkwell",
    description: "Stories worth your time, from writers worth following.",
    type: "website",
    siteName: "Inkwell",
  },
  twitter: {
    card: "summary",
    title: "Inkwell",
    description: "Stories worth your time, from writers worth following.",
  },
  robots: { index: true, follow: true },
};

/** Browser chrome follows the resolved theme (cookie → account → Corporate). */
export async function generateViewport(): Promise<Viewport> {
  const theme = await resolveThemePreference();
  return { themeColor: THEMES[theme].themeColor };
}

/**
 * Theme is resolved on the server and rendered as <html data-theme="…">:
 * the inkwell-theme cookie (set in Settings → Appearance) wins,
 * then the signed-in user's stored UserSettings.theme, then the
 * Corporate default. Legacy system/light/dark values map on read
 * (see src/lib/theme.ts). No inline script, so the nonce CSP is
 * unchanged and there is no flash of the wrong theme.
 */
const resolveThemePreference = cache(async (): Promise<ThemePreference> => {
  const cookieValue = (await cookies()).get(THEME_COOKIE)?.value;
  if (cookieValue) return parseThemePreference(cookieValue);
  if (getDb()) {
    const user = await getCurrentUser();
    if (user) {
      const theme = await getDbTheme(user.id);
      if (theme) return parseThemePreference(theme);
    }
  }
  return "corporate";
});

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const themePreference = await resolveThemePreference();
  return (
    <html
      lang="en"
      data-theme={themePreference}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        {/* Covers stream directly from the Pexels CDN; warm DNS+TLS
            during HTML parse so the first photo does not pay for it. */}
        <link rel="preconnect" href="https://images.pexels.com" />
        <link rel="dns-prefetch" href="https://images.pexels.com" />
      </head>
      <body>
        <NavigationProgress />
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Header />
        <HeaderScrollShadow />
        <GuestBanner />
        <main id="main">{children}</main>
        <Footer />
        <BottomNav />
      </body>
    </html>
  );
}
