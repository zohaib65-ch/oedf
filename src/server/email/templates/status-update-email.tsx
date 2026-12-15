import { Text } from "react-email";

import { APPLICATION_STATUS_PATH } from "@/lib/constants/site";
import { absoluteUrl } from "@/lib/seo";
import {
  EmailButton,
  EmailLayout,
  referenceStyle,
  textStyle,
  EmailGreeting,
} from "@/server/email/templates/email-layout";

/** The statuses that send this email. Documents Required has its own email (`MoreInformationEmail`). */
export const STATUS_UPDATE_EMAIL_STATUSES = [
  "UNDER_REVIEW",
  "VERIFIED",
  "APPROVED",
  "REJECTED",
  "WAITLISTED",
  "COMPLETED",
  "PUBLISHED",
] as const;

type StatusUpdateEmailStatus = (typeof STATUS_UPDATE_EMAIL_STATUSES)[number];

/**
 * What the applicant is told for each status. Draft wording for client approval (open-questions
 * F43). Staff's reason is never included: a rejected applicant is asked to contact the office.
 */
const STATUS_UPDATE_WORDING: Record<
  StatusUpdateEmailStatus,
  { subject: string; heading: string; body: string }
> = {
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
};

/** The email's subject line, with the reference number. */
export function statusUpdateSubject(status: StatusUpdateEmailStatus, referenceNumber: string) {
  return `${STATUS_UPDATE_WORDING[status].subject} (${referenceNumber})`;
}

interface StatusUpdateEmailProps {
  applicantName: string;
  officeName: string;
  referenceNumber: string;
  status: StatusUpdateEmailStatus;
}

/** Tells the applicant their submission's new status. Replies go to the office (`replyTo`). */
export function StatusUpdateEmail({
  applicantName,
  officeName,
  referenceNumber,
  status,
}: StatusUpdateEmailProps) {
  const wording = STATUS_UPDATE_WORDING[status];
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
