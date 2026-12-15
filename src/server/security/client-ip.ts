import "server-only";

import { getServerEnv } from "@/env";

const UNKNOWN_IP = "unknown";

/**
 * The headers the visitor's IP is read from, in order. A visitor can send any header, so only a
 * header the host sets itself (replacing whatever the visitor sent) is trusted:
 * - on Vercel, `x-vercel-forwarded-for`, which only Vercel sets;
 * - elsewhere, `x-real-ip`, which the reverse proxy in front of the app must set to the connecting
 *   address (Nginx: `proxy_set_header X-Real-IP $remote_addr;`).
 *
 * `x-forwarded-for` is never used: its first entry is whatever the visitor typed, so a new value
 * on every request would get round every rate limit. Better Auth reads the same headers.
 */
export function getClientIpHeaders(): string[] {
  return getServerEnv().VERCEL === "1" ? ["x-vercel-forwarded-for"] : ["x-real-ip"];
}

/** The visitor's IP address as the host reports it. Used only for rate limits and the audit log. */
export function getClientIp(request: { headers: Headers }): string {
  for (const name of getClientIpHeaders()) {
    // A header with several addresses lists the proxies too; the first one is the visitor's.
    const ip = request.headers.get(name)?.split(",")[0]?.trim();
    if (ip) {
      return ip;
    }
  }
  return UNKNOWN_IP;
}
