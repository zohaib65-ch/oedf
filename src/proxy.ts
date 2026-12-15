import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

import { publicEnv } from "@/env";
import { PORTAL_SIGN_IN_PATH } from "@/lib/constants/navigation";
import { buildContentSecurityPolicy } from "@/lib/security-headers";

// Pages a signed-out person must reach: signing in, and getting back in after a forgotten password.
const OPEN_PORTAL_PATHS = new Set([
  PORTAL_SIGN_IN_PATH,
  "/portal/forgot-password",
  "/portal/reset-password",
]);

const IS_DEV = process.env.NODE_ENV === "development";
const IS_HTTPS = publicEnv.NEXT_PUBLIC_SITE_URL.startsWith("https://");

/**
 * A fast check that sends signed-out visitors to the sign-in page. It only looks for the session
 * cookie, so it is a convenience, not security: every portal page and API route checks the real
 * session and permission again on the server.
 */
function isSignedOutPortalVisit(request: NextRequest): boolean {
  const { pathname } = request.nextUrl;
  return (
    pathname.startsWith("/portal") &&
    !OPEN_PORTAL_PATHS.has(pathname) &&
    getSessionCookie(request) === null
  );
}

/**
 * Every page gets a Content-Security-Policy with a fresh nonce. Next.js reads the nonce from the
 * request's CSP header while rendering and adds it to its own scripts.
 */
export function proxy(request: NextRequest) {
  if (isSignedOutPortalVisit(request)) {
    return NextResponse.redirect(new URL(PORTAL_SIGN_IN_PATH, request.url));
  }

  const nonce = btoa(crypto.randomUUID());
  const policy = buildContentSecurityPolicy({ isDev: IS_DEV, isHttps: IS_HTTPS, nonce });
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("Content-Security-Policy", policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

// Pages only: not the API, Next.js's own files or files with an extension (images, PDFs).
export const config = {
  matcher: ["/((?!api/|_next/static|_next/image|.*\\.[a-z0-9]+$).*)"],
};
