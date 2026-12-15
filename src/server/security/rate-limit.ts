import "server-only";
import { createHash } from "node:crypto";

import { AppError } from "@/server/http/errors";
import { incrementRateLimit } from "@/server/repositories/rate-limit.repository";

interface RateLimitRule {
  /** Names what is limited, for example `application` or `contact`. */
  scope: string;
  /** Visitor IP, staff account ID or another identifier; only its hash is stored. */
  subject: string;
  limit: number;
  windowMs: number;
}

/**
 * Counts one call for the subject and scope and says whether it is still within `limit` for the
 * window. The window is fixed (for example 10:00 to 10:10). The subject is stored only as a hash.
 */
export async function isWithinRateLimit({
  scope,
  subject,
  limit,
  windowMs,
}: RateLimitRule): Promise<boolean> {
  const windowIndex = Math.floor(Date.now() / windowMs);
  const subjectHash = createHash("sha256").update(subject).digest("hex").slice(0, 32);
  const expiresAt = new Date((windowIndex + 1) * windowMs);

  const count = await incrementRateLimit(`${scope}:${subjectHash}:${windowIndex}`, expiresAt);
  return count <= limit;
}

/** Allows `limit` calls per window for one subject and scope, then throws a 429. */
export async function enforceRateLimit(rule: RateLimitRule): Promise<void> {
  if (!(await isWithinRateLimit(rule))) {
    throw new AppError(
      "RATE_LIMITED",
      "Too many attempts. Please wait a few minutes and try again.",
    );
  }
}
