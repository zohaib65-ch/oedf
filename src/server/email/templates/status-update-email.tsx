import { Text } from "react-email";

import type { DEPARTMENT_CODES } from "@/lib/constants/enums";
import { APPLICATION_STATUS_PATH } from "@/lib/constants/site";
import { absoluteUrl } from "@/lib/seo";
import {
  EmailButton,
  EmailLayout,
  referenceStyle,
  textStyle,
  EmailGreeting,
} from "@/server/email/templates/email-layout";

/**
 * The statuses that send this email. Documents Required has its own email (`MoreInformationEmail`),
 * and so has Meeting Scheduled (`MeetingConfirmedEmail`).
 */
export const STATUS_UPDATE_EMAIL_STATUSES = [
  "UNDER_REVIEW",
  "VERIFIED",
  "APPROVED",
  "REJECTED",
  "WAITLISTED",
  "COMPLETED",
  "PUBLISHED",
  "APPROVED_FOR_DISCUSSION",
  "ACCEPTED",
  "CLOSED",
] as const;

type StatusUpdateEmailStatus = (typeof STATUS_UPDATE_EMAIL_STATUSES)[number];
type DepartmentCode = (typeof DEPARTMENT_CODES)[number];

interface Wording {
  subject: string;
  heading: string;
  body: string;
}

/**
 * What the applicant is told for each status. Draft wording for client approval (open-questions
 * F43). Staff's reason is never included: a rejected applicant is asked to contact the office.
 */
const STATUS_UPDATE_WORDING: Record<StatusUpdateEmailStatus, Wording> = {
  UNDER_REVIEW: {
    subject: "Your submission is under review",
    heading: "Your submission is under review",
    body: "has started reviewing your submission. We will email you when there is a decision or if anything more is needed.",
  },
  VERIFIED: {
    subject: "Your submission has been verified",
    heading: "Your submission has been verified",
    body: "has checked and verified the details and documents you sent. A decision will follow, and we will email you when it is made.",
  },
  APPROVED: {
    subject: "Your submission has been approved",
    heading: "Your submission has been approved",
    body: "is pleased to tell you that your submission has been approved. The office will contact you about the next steps.",
  },
  REJECTED: {
    subject: "A decision on your submission",
    heading: "A decision on your submission",
    body: "has reviewed your submission and is unable to approve it at this time. For more information, please contact the office, quoting your reference number.",
  },
  WAITLISTED: {
    subject: "Your submission has been waitlisted",
    heading: "Your submission has been waitlisted",
    body: "has placed your submission on the waiting list. If a place becomes available, the office will contact you.",
  },
  COMPLETED: {
    subject: "Your submission is complete",
    heading: "Your submission is complete",
    body: "has marked your submission as completed. Thank you for working with the OEDF.",
  },
  PUBLISHED: {
    subject: "Your work has been published",
    heading: "Your work has been published",
    body: "has published your work on the OEDF website, credited to you and your co-authors.",
  },
  APPROVED_FOR_DISCUSSION: {
    subject: "Your inquiry has been approved for discussion",
    heading: "Your inquiry has been approved for discussion",
    body: "has reviewed your inquiry and approved it for discussion. The office will contact you about the next steps.",
  },
  ACCEPTED: {
    subject: "Your inquiry has been accepted",
    heading: "Your inquiry has been accepted",
    body: "is pleased to tell you that your inquiry has been accepted. The office will contact you about the next steps.",
  },
  CLOSED: {
    subject: "Your inquiry has been closed",
    heading: "Your inquiry has been closed",
    body: "has closed your inquiry. If you have a question about it, please contact the office, quoting your reference number.",
  },
};

/** The Office of the President speaks of inquiries; its other statuses share the wording above. */
const INQUIRY_WORDING: Partial<Record<StatusUpdateEmailStatus, Wording>> = {
  UNDER_REVIEW: {
    subject: "Your inquiry is under review",
    heading: "Your inquiry is under review",
    body: "has started reviewing your inquiry. We will email you when there is a decision or if anything more is needed.",
  },
  REJECTED: {
    subject: "A decision on your inquiry",
    heading: "A decision on your inquiry",
    body: "has reviewed your inquiry and is unable to take it forward at this time. For more information, please contact the office, quoting your reference number.",
  },
};

function wordingFor(status: StatusUpdateEmailStatus, office: DepartmentCode | undefined): Wording {
  return (
    (office === "PRESIDENT_OFFICE" ? INQUIRY_WORDING[status] : undefined) ??
    STATUS_UPDATE_WORDING[status]
  );
}

/** The email's subject line, with the reference number. */
export function statusUpdateSubject(
  status: StatusUpdateEmailStatus,
  referenceNumber: string,
  office: DepartmentCode | undefined,
) {
  return `${wordingFor(status, office).subject} (${referenceNumber})`;
}

interface StatusUpdateEmailProps {
  applicantName: string;
  officeName: string;
  referenceNumber: string;
  status: StatusUpdateEmailStatus;
  office: DepartmentCode | undefined;
}

/** Tells the applicant their submission's new status. Replies go to the office (`replyTo`). */
export function StatusUpdateEmail({
  applicantName,
  officeName,
  referenceNumber,
  status,
  office,
}: StatusUpdateEmailProps) {
  const wording = wordingFor(status, office);
  return (
    <EmailLayout preview={`${wording.heading} (${referenceNumber}).`} heading={wording.heading}>
      <EmailGreeting name={applicantName} />
      <Text style={textStyle}>
        {officeName} {wording.body}
      </Text>
      <Text style={referenceStyle}>{referenceNumber}</Text>
      <EmailButton href={absoluteUrl(APPLICATION_STATUS_PATH)}>Check your status</EmailButton>
    </EmailLayout>
  );
}
