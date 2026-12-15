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

interface SubmissionReceivedEmailProps {
  applicantName: string;
  formTitle: string;
  officeName: string;
  referenceNumber: string;
}

/** The applicant's acknowledgement, with the reference number. Draft wording (open-questions D15). */
export function SubmissionReceivedEmail({
  applicantName,
  formTitle,
  officeName,
  referenceNumber,
}: SubmissionReceivedEmailProps) {
  return (
    <EmailLayout
      preview={`We received your ${formTitle}. Reference ${referenceNumber}.`}
      heading="We received your submission"
    >
      <EmailGreeting name={applicantName} />
      <Text style={textStyle}>
        Thank you. {officeName} has received your {formTitle}. Your reference number is:
      </Text>
      <Text style={referenceStyle}>{referenceNumber}</Text>
      <Text style={textStyle}>
        Keep this number. With this email address, it lets you check where your submission stands at
        any time.
      </Text>
      <EmailButton href={absoluteUrl(APPLICATION_STATUS_PATH)}>Check your status</EmailButton>
      <Text style={textStyle}>If the office needs anything more from you, we will email you.</Text>
    </EmailLayout>
  );
}
