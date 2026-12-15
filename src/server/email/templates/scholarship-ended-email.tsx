import { Text } from "react-email";

import { absoluteUrl } from "@/lib/seo";
import {
  EmailButton,
  EmailLayout,
  textStyle,
  EmailGreeting,
} from "@/server/email/templates/email-layout";

interface ScholarshipEndedEmailProps {
  applicantName: string;
  referenceNumber: string;
  reason: string;
}

/** Sent when staff delete a scholarship award: the scholarship has ended, and why. */
export function ScholarshipEndedEmail({
  applicantName,
  referenceNumber,
  reason,
}: ScholarshipEndedEmailProps) {
  return (
    <EmailLayout
      preview={`Your scholarship ${referenceNumber} has ended.`}
      heading="Your scholarship has ended"
    >
      <EmailGreeting name={applicantName} />
      <Text style={textStyle}>
        We are writing to let you know that your scholarship (reference {referenceNumber}) has
        ended.
      </Text>
      <Text style={textStyle}>
        <strong>Reason:</strong> {reason}
      </Text>
      <Text style={textStyle}>If you have questions, we are happy to help.</Text>
      <EmailButton href={absoluteUrl("/contact")}>Contact us</EmailButton>
    </EmailLayout>
  );
}
