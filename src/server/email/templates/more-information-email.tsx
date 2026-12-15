import { Text } from "react-email";

import { APPLICATION_STATUS_PATH } from "@/lib/constants/site";
import { absoluteUrl } from "@/lib/seo";
import {
  EmailButton,
  EmailLayout,
  textStyle,
  EmailGreeting,
} from "@/server/email/templates/email-layout";

interface MoreInformationEmailProps {
  applicantName: string;
  officeName: string;
  formTitle: string;
  referenceNumber: string;
  message: string;
}

/** Tells the applicant which documents or details are missing (Documents Required). Replies go to the office (`replyTo`). */
export function MoreInformationEmail({
  applicantName,
  officeName,
  formTitle,
  referenceNumber,
  message,
}: MoreInformationEmailProps) {
  return (
    <EmailLayout
      preview={`Documents required for ${referenceNumber}.`}
      heading="Documents required"
    >
      <EmailGreeting name={applicantName} />
      <Text style={textStyle}>
        To continue with your {formTitle} ({referenceNumber}), {officeName} needs the following:
      </Text>
      <Text style={{ ...textStyle, whiteSpace: "pre-wrap" }}>{message}</Text>
      <Text style={textStyle}>
        You can upload the files on the status page with your reference number and this email
        address, or reply to this email quoting your reference number.
      </Text>
      <EmailButton href={absoluteUrl(APPLICATION_STATUS_PATH)}>Upload your documents</EmailButton>
    </EmailLayout>
  );
}
