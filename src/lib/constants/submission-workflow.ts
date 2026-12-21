import type { DEPARTMENT_CODES, SUBMISSION_STATUSES } from "@/lib/constants/enums";
import { SUBMISSION_STATUS_LABELS } from "@/lib/constants/labels";

export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];
type DepartmentCode = (typeof DEPARTMENT_CODES)[number];

/** The office with its own status list (the client's, change request December 2026). */
const INQUIRY_OFFICE: DepartmentCode = "PRESIDENT_OFFICE";

const isInquiryOffice = (office: DepartmentCode | undefined) => office === INQUIRY_OFFICE;

/**
 * Where a submission can go from each status (the client's list). While it is open, the office can
 * review it, ask for documents, verify it, waitlist it or decide (Approved, Rejected). An approved
 * submission is later Completed, or Published when it is research. Archiving is possible from every
 * status, and Restore brings an archived submission back to Under Review. Published is offered only
 * on research (a form or option with a `publication` mapping).
 */
const STANDARD_TRANSITIONS: Record<SubmissionStatus, readonly SubmissionStatus[]> = {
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
  APPROVED_FOR_DISCUSSION: [],
  MEETING_SCHEDULED: [],
  ACCEPTED: [],
  CLOSED: [],
};

/**
 * The Office of the President's own list: New Inquiry (saved as Submitted), Under Review,
 * Additional Information Required (saved as Documents Required, so the applicant uploads on the
 * status page as with any office), Approved for Discussion, Meeting Scheduled, Accepted, Rejected
 * and Closed. A closed inquiry can be reopened for review.
 */
const INQUIRY_TRANSITIONS: Record<SubmissionStatus, readonly SubmissionStatus[]> = {
  SUBMITTED: [
    "UNDER_REVIEW",
    "DOCUMENTS_REQUIRED",
    "APPROVED_FOR_DISCUSSION",
    "REJECTED",
    "CLOSED",
  ],
  UNDER_REVIEW: [
    "DOCUMENTS_REQUIRED",
    "APPROVED_FOR_DISCUSSION",
    "MEETING_SCHEDULED",
    "ACCEPTED",
    "REJECTED",
    "CLOSED",
  ],
  DOCUMENTS_REQUIRED: ["UNDER_REVIEW", "APPROVED_FOR_DISCUSSION", "REJECTED", "CLOSED"],
  APPROVED_FOR_DISCUSSION: [
    "DOCUMENTS_REQUIRED",
    "MEETING_SCHEDULED",
    "ACCEPTED",
    "REJECTED",
    "CLOSED",
  ],
  MEETING_SCHEDULED: ["DOCUMENTS_REQUIRED", "ACCEPTED", "REJECTED", "CLOSED"],
  ACCEPTED: ["CLOSED"],
  REJECTED: ["CLOSED"],
  CLOSED: ["UNDER_REVIEW"],
  VERIFIED: [],
  APPROVED: [],
  WAITLISTED: [],
  COMPLETED: [],
  PUBLISHED: [],
  ARCHIVED: [],
};

/** Where a submission of this office can go from a status. */
export function submissionTransitions(
  office: DepartmentCode | undefined,
  status: SubmissionStatus,
): readonly SubmissionStatus[] {
  return (isInquiryOffice(office) ? INQUIRY_TRANSITIONS : STANDARD_TRANSITIONS)[status];
}

/** The statuses an office's submissions can have; with no office, every office's. */
export function officeStatuses(office: DepartmentCode | undefined): SubmissionStatus[] {
  const all = Object.keys(SUBMISSION_STATUS_LABELS) as SubmissionStatus[];
  if (office === undefined) {
    return all;
  }
  const transitions = isInquiryOffice(office) ? INQUIRY_TRANSITIONS : STANDARD_TRANSITIONS;
  return all.filter((status) => status === "SUBMITTED" || transitions[status].length > 0);
}

/** The Office of the President's names for the two statuses it shares with the other offices. */
const INQUIRY_LABELS: Partial<Record<SubmissionStatus, string>> = {
  SUBMITTED: "New Inquiry",
  DOCUMENTS_REQUIRED: "Additional Information Required",
};

/** A status's name as its office calls it. */
export function submissionStatusLabel(
  office: DepartmentCode | undefined,
  status: SubmissionStatus,
): string {
  return (
    (isInquiryOffice(office) ? INQUIRY_LABELS[status] : undefined) ??
    SUBMISSION_STATUS_LABELS[status]
  );
}

/** The status that records an agreed meeting on every submission of this office, if any. */
export function meetingStatusOf(office: DepartmentCode | undefined): SubmissionStatus | undefined {
  return isInquiryOffice(office) ? "MEETING_SCHEDULED" : undefined;
}

/** The moves Staff may make: reviewing, asking for documents (or information) and verifying. */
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
  return from === "ARCHIVED" || from === "CLOSED" || !REVIEW_MOVES.has(to);
}

/** The button text for each move. On research, asking for documents is asking for corrections. */
export function statusActionLabel(
  from: SubmissionStatus,
  to: SubmissionStatus,
  isResearch: boolean,
  office?: DepartmentCode,
): string {
  if (from === "ARCHIVED") {
    return "Restore";
  }
  if (from === "CLOSED") {
    return "Reopen";
  }
  if (isResearch && to === "DOCUMENTS_REQUIRED") {
    return "Request corrections";
  }
  if (isInquiryOffice(office) && to === "DOCUMENTS_REQUIRED") {
    return "Request information";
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
  APPROVED_FOR_DISCUSSION: "Approve for discussion",
  MEETING_SCHEDULED: "Schedule meeting",
  ACCEPTED: "Accept",
  CLOSED: "Close",
};

const POSITIVE: ReadonlySet<SubmissionStatus> = new Set([
  "VERIFIED",
  "APPROVED",
  "COMPLETED",
  "PUBLISHED",
  "APPROVED_FOR_DISCUSSION",
  "MEETING_SCHEDULED",
  "ACCEPTED",
]);

/** How a status looks in a list: still moving, a good outcome, or closed. */
export function submissionStatusTone(status: SubmissionStatus): "progress" | "positive" | "closed" {
  if (POSITIVE.has(status)) {
    return "positive";
  }
  return status === "REJECTED" || status === "ARCHIVED" || status === "CLOSED"
    ? "closed"
    : "progress";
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
  APPROVED_FOR_DISCUSSION:
    "Your inquiry has been approved for discussion. The office will contact you about the next steps.",
  MEETING_SCHEDULED: "A meeting has been scheduled. We have emailed you its date, time and type.",
  ACCEPTED: "Your inquiry has been accepted. The office will contact you about the next steps.",
  CLOSED: "This inquiry is closed. Contact us if you have a question about it.",
} satisfies Record<SubmissionStatus, string>;

const INQUIRY_NEXT_STEPS: Partial<Record<SubmissionStatus, string>> = {
  SUBMITTED: "We have received your inquiry. The President's Office will start reviewing it soon.",
  DOCUMENTS_REQUIRED:
    "The office needs more information from you. Please see the message below and upload the files here.",
  REJECTED:
    "The office is unable to take your inquiry forward at this time. You can contact us for more information.",
};

/**
 * What an applicant sees on the status page: the client's status name (an archived one reads
 * "Closed") and what happens next. Never includes personal details.
 */
export function publicSubmissionStatus(
  office: DepartmentCode | undefined,
  status: SubmissionStatus,
): {
  label: string;
  nextStep: string;
} {
  return {
    label: status === "ARCHIVED" ? "Closed" : submissionStatusLabel(office, status),
    nextStep:
      (isInquiryOffice(office) ? INQUIRY_NEXT_STEPS[status] : undefined) ??
      PUBLIC_NEXT_STEPS[status],
  };
}
