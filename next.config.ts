import type { NextConfig } from "next";

/**
 * Static security headers for every response (including static assets,
 * which middleware skips). The Content-Security-Policy is set per-request
 * in src/middleware.ts because it carries a fresh script nonce.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: [
      "camera=()",
      "microphone=()",
      "geolocation=()",
      "payment=()",
      "usb=()",
      "serial=()",
      "bluetooth=()",
      "midi=()",
      "magnetometer=()",
      "gyroscope=()",
      "accelerometer=()",
      "display-capture=()",
      "interest-cohort=()",
    ].join(", "),
  },
  // HSTS is ignored by browsers over plain HTTP (local dev), and takes
  // effect once the production domain serves HTTPS. Submit the domain
  // to the preload list only once HTTPS is permanent on all subdomains.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    // Covers come from the Pexels CDN via a custom loader (see
    // src/lib/pexels-loader.ts): free CDN, no optimizer quota/hop.
    loader: "custom",
    loaderFile: "./src/lib/pexels-loader.ts",
    remotePatterns: [{ protocol: "https", hostname: "images.pexels.com" }],
    // Trim srcset bloat: covers render at 96-160px (cards) / 728px (article).
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [96, 128, 160, 256, 384],
  },
  experimental: {
    // Page-enter motion is the template.tsx fade-rise (globals.css
    // `.page-transition`): the experimental View Transitions cross-fade
    // was too subtle to perceive and compounded with it, so it is off.
    // Client router cache: revisiting a page (back/forward, repeat
    // clicks) within 30s renders instantly from cache instead of
    // re-running server queries. Server data itself is already
    // tag-cached for 60s with mutation invalidation, so 30s of
    // client reuse does not serve stale content after a write the
    // user just made (mutations also refresh the router).
    staleTimes: { dynamic: 30, static: 180 },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
