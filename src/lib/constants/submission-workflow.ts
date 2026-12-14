import type { SUBMISSION_STATUSES } from "@/lib/constants/enums";
import { SUBMISSION_STATUS_LABELS } from "@/lib/constants/labels";

export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

/**
 * Where a submission can go from each status (the client's list). While it is open, the office can
 * review it, ask for documents, verify it, waitlist it or decide (Approved, Rejected). An approved
 * submission is later Completed, or Published when it is research. Archiving is possible from every
 * status, and Restore brings an archived submission back to Under Review. Published is offered only
 * on research (a form or option with a `publication` mapping).
 */
export const SUBMISSION_TRANSITIONS: Record<SubmissionStatus, readonly SubmissionStatus[]> = {
  SUBMITTED: [
    "UNDER_REVIEW",
    "DOCUMENTS_REQUIRED",
    "VERIFIED",
    "APPROVED",
    "REJECTED",
    "WAITLISTED",
    "ARCHIVED",
  ],
  UNDER_REVIEW: [
    "DOCUMENTS_REQUIRED",
    "VERIFIED",
    "APPROVED",
    "REJECTED",
    "WAITLISTED",
    "ARCHIVED",
  ],
  DOCUMENTS_REQUIRED: [
    "UNDER_REVIEW",
    "VERIFIED",
    "APPROVED",
    "REJECTED",
    "WAITLISTED",
    "ARCHIVED",
  ],
  VERIFIED: ["DOCUMENTS_REQUIRED", "APPROVED", "REJECTED", "WAITLISTED", "ARCHIVED"],
  WAITLISTED: ["APPROVED", "REJECTED", "ARCHIVED"],
  APPROVED: ["COMPLETED", "PUBLISHED", "ARCHIVED"],
  REJECTED: ["ARCHIVED"],
  COMPLETED: ["ARCHIVED"],
  PUBLISHED: ["ARCHIVED"],
  ARCHIVED: ["UNDER_REVIEW"],
};

/** The moves Staff may make: reviewing, asking for documents and verifying. */
const REVIEW_MOVES: ReadonlySet<SubmissionStatus> = new Set([
  "UNDER_REVIEW",
  "DOCUMENTS_REQUIRED",
  "VERIFIED",
]);

/**
 * Staff may review, ask for documents and verify. Everything else, and bringing a submission back
 * from the archive, is a decision for the office's Director (or Super Admin).
 */
export function isDecisionMove(from: SubmissionStatus, to: SubmissionStatus): boolean {
  return from === "ARCHIVED" || !REVIEW_MOVES.has(to);
}

/** The button text for each move. On research, asking for documents is asking for corrections. */
export function statusActionLabel(
  from: SubmissionStatus,
  to: SubmissionStatus,
  isResearch: boolean,
): string {
  if (from === "ARCHIVED") {
    return "Restore";
  }
  if (isResearch && to === "DOCUMENTS_REQUIRED") {
    return "Request corrections";
  }
  return SUBMISSION_ACTION_LABELS[to];
}

const SUBMISSION_ACTION_LABELS: Record<SubmissionStatus, string> = {
  SUBMITTED: "Mark submitted",
  UNDER_REVIEW: "Start review",
  DOCUMENTS_REQUIRED: "Request documents",
  VERIFIED: "Mark verified",
  APPROVED: "Approve",
  REJECTED: "Reject",
  WAITLISTED: "Waitlist",
  COMPLETED: "Mark completed",
  PUBLISHED: "Publish",
  ARCHIVED: "Archive",
};

const POSITIVE: ReadonlySet<SubmissionStatus> = new Set([
  "VERIFIED",
  "APPROVED",
  "COMPLETED",
  "PUBLISHED",
]);

/** How a status looks in a list: still moving, a good outcome, or closed. */
export function submissionStatusTone(status: SubmissionStatus): "progress" | "positive" | "closed" {
  if (POSITIVE.has(status)) {
    return "positive";
  }
  return status === "REJECTED" || status === "ARCHIVED" ? "closed" : "progress";
}

/** What happens next, for the public status page. Draft wording (docs/open-questions.md, D15). */
const PUBLIC_NEXT_STEPS = {
  SUBMITTED: "We have received your submission. The office will start reviewing it soon.",
  UNDER_REVIEW: "The office is reviewing your submission. We will contact you if we need anything.",
  DOCUMENTS_REQUIRED:
    "The office needs documents or information from you. Please see the message below and upload the files here.",
  VERIFIED: "Your details and documents have been checked. The office will decide soon.",
  APPROVED: "Your submission was approved. The office will contact you about the next steps.",
  REJECTED:
    "Your submission was not successful this time. You can contact us for more information.",
  WAITLISTED:
    "You are on the waiting list. The office will contact you if a place becomes available.",
  COMPLETED: "This submission is complete. Thank you.",
  PUBLISHED: "Your submission was approved and published. Thank you for your contribution.",
  ARCHIVED: "This submission is closed. Contact us if you have a question about it.",
} satisfies Record<SubmissionStatus, string>;

/**
 * What an applicant sees on the status page: the client's status name (an archived one reads
 * "Closed") and what happens next. Never includes personal details.
 */
export function publicSubmissionStatus(status: SubmissionStatus): {
  label: string;
  nextStep: string;
} {
  return {
    label: status === "ARCHIVED" ? "Closed" : SUBMISSION_STATUS_LABELS[status],
    nextStep: PUBLIC_NEXT_STEPS[status],
  };
}
