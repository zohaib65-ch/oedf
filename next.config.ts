import type { NextConfig } from "next";

import { getServerEnv } from "./src/env";
import { LEGACY_REDIRECTS } from "./src/lib/constants/redirects";
import { buildSecurityHeaders } from "./src/lib/security-headers";

// The app refuses to start (and to build) when an environment variable is missing or malformed.
const { CLOUDINARY_URL } = getServerEnv();

// Public images come only from this project's own Cloudinary account (the cloud name is the host
// of CLOUDINARY_URL). Without it, no remote image is allowed.
const cloudName = CLOUDINARY_URL ? new URL(CLOUDINARY_URL).hostname : undefined;

// Pages render at request time so each carries its own CSP nonce (see src/proxy.ts), so Cache
// Components stay off. Public service reads still use "use cache", which `useCache` enables.
const nextConfig: NextConfig = {
  experimental: {
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- the only way to keep "use cache" with Cache Components off.
    useCache: true,
  },
  poweredByHeader: false,
  headers() {
    return Promise.resolve([
      {
        source: "/:path*",
        headers: buildSecurityHeaders(),
      },
    ]);
  },
  redirects() {
    return Promise.resolve(LEGACY_REDIRECTS.map((redirect) => ({ ...redirect, permanent: true })));
  },
  images: {
    remotePatterns: cloudName
      ? [
          {
            protocol: "https",
            hostname: "res.cloudinary.com",
            pathname: `/${cloudName}/image/upload/**`,
          },
        ]
      : [],
  },
};

export default nextConfig;
