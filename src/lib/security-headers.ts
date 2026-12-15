// The security headers. `next.config.ts` sends the fixed ones on every response; `src/proxy.ts`
// sends the Content-Security-Policy on every page, with a fresh nonce per request. The only outside
// source the pages may use is Cloudinary (uploads and images).
//
// Scripts run only with the request's nonce, which Next.js adds to its own scripts while rendering
// (so every page renders at request time). `'strict-dynamic'` lets those scripts load the page's
// chunks. Inline styles stay allowed: Radix positions popovers with `style` attributes.

const CLOUDINARY_UPLOAD = "https://api.cloudinary.com";
const CLOUDINARY_IMAGES = "https://res.cloudinary.com";
const TWO_YEARS_SECONDS = 63_072_000;

interface ContentSecurityPolicyOptions {
  isDev: boolean;
  /** The site is served over https (production and previews), so plain http links are upgraded. */
  isHttps: boolean;
  /** This request's random nonce. */
  nonce: string;
}

export function buildContentSecurityPolicy({
  isDev,
  isHttps,
  nonce,
}: ContentSecurityPolicyOptions): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // React needs eval only in development, for its debugging tools.
    "script-src": [
      "'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      ...(isDev ? ["'unsafe-eval'"] : []),
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", CLOUDINARY_IMAGES],
    "font-src": ["'self'"],
    // Uploads go straight from the browser to Cloudinary; development also needs the reload socket.
    "connect-src": ["'self'", CLOUDINARY_UPLOAD, ...(isDev ? ["ws:"] : [])],
    "frame-src": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
    ...(isHttps ? { "upgrade-insecure-requests": [] } : {}),
  };
  return Object.entries(directives)
    .map(([name, values]) => [name, ...values].join(" "))
    .join("; ");
}

/** The headers that do not change per request. */
export function buildSecurityHeaders(): { key: string; value: string }[] {
  return [
    {
      key: "Strict-Transport-Security",
      value: `max-age=${String(TWO_YEARS_SECONDS)}; includeSubDomains; preload`,
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value:
        "camera=(), microphone=(), geolocation=(self), payment=(), usb=(), browsing-topics=(), interest-cohort=()",
    },
    // For browsers that predate `frame-ancestors`.
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}
