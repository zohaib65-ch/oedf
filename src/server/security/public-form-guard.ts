import "server-only";

import { AppError } from "@/server/http/errors";
import { getClientIp } from "@/server/security/client-ip";
import { enforceRateLimit } from "@/server/security/rate-limit";

const TEN_MINUTES_MS = 10 * 60 * 1000;

/** At most 5 submissions per 10 minutes per IP per form. */
export const FORM_RATE_LIMIT = { limit: 5, windowMs: TEN_MINUTES_MS } as const;
/** Reading a status or asking for upload permission is lighter than submitting a form. */
export const LOOKUP_RATE_LIMIT = { limit: 10, windowMs: TEN_MINUTES_MS } as const;
export const UPLOAD_RATE_LIMIT = { limit: 30, windowMs: TEN_MINUTES_MS } as const;
/**
 * Per reference number, email or phone, whatever the IP: 20 tries an hour, so guessing cannot be
 * spread across many IPs.
 */
const TARGET_RATE_LIMIT = { limit: 20, windowMs: 60 * 60 * 1000 } as const;

interface GuardInput {
  /** Names the form, so each form has its own limit. */
  scope: string;
  limit: number;
  windowMs: number;
  /** The honeypot field. Real visitors never see it, so any value means a bot. */
  faxNumber?: string | undefined;
  /** The values being checked (reference number, email, phone), each limited on its own. */
  targets?: readonly string[];
}

/**
 * The checks every public request passes first: the honeypot, the per-IP rate limit, then a limit
 * per target value.
 */
export async function guardPublicRequest(
  request: Request,
  { scope, limit, windowMs, faxNumber, targets = [] }: GuardInput,
): Promise<void> {
  if (faxNumber) {
    throw new AppError("VALIDATION_ERROR", "We could not accept this submission.");
  }
  const ip = getClientIp(request);
  await enforceRateLimit({ scope, ip, limit, windowMs });
  for (const target of new Set(targets.map((value) => value.trim().toLowerCase()))) {
    if (target) {
      // The rate limit hashes the key, so the value itself is never stored.
      await enforceRateLimit({ scope: `${scope}:target`, ip: target, ...TARGET_RATE_LIMIT });
    }
  }
}
