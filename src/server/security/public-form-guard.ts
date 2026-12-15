import "server-only";

import { AppError } from "@/server/http/errors";
import { getClientIp } from "@/server/security/client-ip";
import { enforceRateLimit, isWithinRateLimit } from "@/server/security/rate-limit";

const TEN_MINUTES_MS = 10 * 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;

/** At most 30 form submissions per 10 minutes per IP per form. */
export const FORM_RATE_LIMIT = { limit: 30, windowMs: TEN_MINUTES_MS } as const;
/** Reading a status or asking for upload permission is lighter than submitting a form. */
export const LOOKUP_RATE_LIMIT = { limit: 30, windowMs: TEN_MINUTES_MS } as const;
/**
 * Upload permissions: 150 per 10 minutes for a shared connection (a school lab, a mobile network),
 * but 600 a day, so one IP cannot keep filling storage with files that are never sent (each file
 * waits up to a day for the cleanup).
 */
export const UPLOAD_RATE_LIMIT = { limit: 150, windowMs: TEN_MINUTES_MS, dailyLimit: 600 } as const;
/**
 * Per reference number, email or phone, whatever the IP: 20 tries an hour and 50 a day, so guessing
 * cannot be spread across many IPs, nor across the hours of a day.
 */
const TARGET_RATE_LIMITS = [
  { window: "hour", limit: 20, windowMs: ONE_HOUR_MS },
  { window: "day", limit: 50, windowMs: 24 * ONE_HOUR_MS },
] as const;
/**
 * Confirmation emails to one address, whatever the IP: 10 per UTC calendar day (a fixed window, not
 * a rolling 24 hours). Past that the form is still saved
 * (its reference number is on screen); only the email is skipped, so no one can flood a stranger's
 * inbox through our forms, and no one can lock a stranger out of a form either.
 */
const APPLICANT_EMAIL_RATE_LIMIT = { limit: 10, windowMs: 24 * ONE_HOUR_MS } as const;

/** One count per reference number and phone for every appeal check: the check itself and the send. */
export const REFERENCE_CHECK_TARGET_SCOPE = "reference-check:target";

const PHONE_LIKE = /^[+\d\s().-]+$/;
const GMAIL_DOMAINS = new Set(["gmail.com", "googlemail.com"]);
/** Providers known to deliver "name+tag@" to "name@". Elsewhere a "+" may be part of the name. */
const PLUS_TAG_DOMAINS = new Set([
  ...GMAIL_DOMAINS,
  "outlook.com",
  "hotmail.com",
  "live.com",
  "icloud.com",
  "proton.me",
  "protonmail.com",
]);

/**
 * One spelling per person, so the limit cannot be dodged by writing the same contact another way:
 * a phone keeps only its digits, with Pakistan's +92 or 0092 written as 0 (0300-1234567,
 * +92 300 1234567, 0092 300 1234567 and 03001234567 are one number), and an email at a known provider drops its "+tag" (and, at Gmail, its dots), which
 * all reach the same inbox.
 */
function canonicalTarget(value: string): string {
  const text = value.trim().toLowerCase();
  if (PHONE_LIKE.test(text)) {
    const digits = text.replace(/\D/g, "").replace(/^00(?=92\d{10}$)/, "");
    return digits.startsWith("92") && digits.length === 12 ? `0${digits.slice(2)}` : digits;
  }
  const at = text.lastIndexOf("@");
  if (at > 0) {
    const domain = text.slice(at + 1);
    let local = text.slice(0, at);
    if (PLUS_TAG_DOMAINS.has(domain)) {
      local = local.split("+")[0] ?? "";
    }
    if (GMAIL_DOMAINS.has(domain)) {
      local = local.replaceAll(".", "");
    }
    return `${local}@${domain === "googlemail.com" ? "gmail.com" : domain}`;
  }
  return text;
}

interface GuardInput {
  /** Names the form, so each form has its own limit. */
  scope: string;
  limit: number;
  windowMs: number;
  /** A second per-IP limit over a UTC day, for requests that cost storage. */
  dailyLimit?: number;
  /** The honeypot field. Real visitors never see it, so any value means a bot. */
  faxNumber?: string | undefined;
  /** The values being checked (reference number, email, phone), each limited on its own. */
  targets?: readonly string[];
  /** Shares the per-target count with another scope; `<scope>:target` unless said otherwise. */
  targetScope?: string;
}

/**
 * The checks every public request passes first: the honeypot, the per-IP rate limit, then a limit
 * per target value.
 */
export async function guardPublicRequest(
  request: Request,
  {
    scope,
    limit,
    windowMs,
    dailyLimit,
    faxNumber,
    targets = [],
    targetScope = `${scope}:target`,
  }: GuardInput,
): Promise<void> {
  if (faxNumber) {
    throw new AppError("VALIDATION_ERROR", "We could not accept this submission.");
  }
  const ip = getClientIp(request);
  await enforceRateLimit({ scope, subject: ip, limit, windowMs });
  if (dailyLimit) {
    await enforceRateLimit({
      scope: `${scope}:day`,
      subject: ip,
      limit: dailyLimit,
      windowMs: 24 * ONE_HOUR_MS,
    });
  }
  for (const target of new Set(targets.map(canonicalTarget))) {
    if (target) {
      // The rate limit hashes the key, so the value itself is never stored.
      for (const { window, limit: targetLimit, windowMs: targetWindowMs } of TARGET_RATE_LIMITS) {
        await enforceRateLimit({
          scope: `${targetScope}:${window}`,
          subject: target,
          limit: targetLimit,
          windowMs: targetWindowMs,
        });
      }
    }
  }
}

/** Whether a confirmation email may still go to this address today (and counts this one). */
export async function mayEmailApplicant(email: string): Promise<boolean> {
  return isWithinRateLimit({
    scope: "applicant-email",
    subject: canonicalTarget(email),
    ...APPLICANT_EMAIL_RATE_LIMIT,
  });
}
